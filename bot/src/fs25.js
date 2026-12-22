const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  EmbedBuilder,
  PermissionFlagsBits
} = require('discord.js');

const STATUS_TITLE = "🌾 Brandon's Farm Server Live Status";
const STAFF_REVIEW_ROLES = ['Farm Manager', 'Moderator', 'Administrator'];
let latestStatus = null;
let previousState = null;
let statusMessageId = null;
let monitorStarted = false;

function decodeXml(value = '') {
  return String(value)
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function attributes(tag = '') {
  const result = {};
  for (const match of tag.matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)) {
    result[match[1]] = decodeXml(match[2]);
  }
  return result;
}

function parseFs25Xml(xml) {
  if (typeof xml !== 'string' || !/<Server\b/i.test(xml)) {
    throw new Error('The FS25 stats feed did not contain a Server element.');
  }

  const serverTag = xml.match(/<Server\b[^>]*>/i)?.[0] || '';
  const slotsTag = xml.match(/<Slots\b[^>]*>/i)?.[0] || '';
  const server = attributes(serverTag);
  const slots = attributes(slotsTag);
  if (!slotsTag) throw new Error('The FS25 stats feed did not contain slot information.');

  const players = [];
  for (const match of xml.matchAll(/<Player\b([^>]*)>([\s\S]*?)<\/Player>|<Player\b([^>]*)\/>/gi)) {
    const attrs = attributes('<Player ' + (match[1] || match[3] || '') + '>');
    const used = String(attrs.isUsed || '').toLowerCase() === 'true';
    if (used) players.push(decodeXml((match[2] || '').replace(/<[^>]+>/g, ' ')) || 'Farmer');
  }

  const mods = [];
  for (const match of xml.matchAll(/<Mod\b([^>]*)>([\s\S]*?)<\/Mod>|<Mod\b([^>]*)\/>/gi)) {
    const attrs = attributes('<Mod ' + (match[1] || match[3] || '') + '>');
    const name = attrs.name || decodeXml((match[2] || '').replace(/<[^>]+>/g, ' '));
    if (name) mods.push(name);
  }

  const used = Number.parseInt(slots.numUsed, 10);
  const capacity = Number.parseInt(slots.capacity, 10);
  return {
    state: 'online',
    serverName: server.name || server.server || "Brandon's Farming Community",
    map: server.mapName || 'Map information unavailable',
    version: server.version || 'Unknown',
    players: Number.isFinite(used) ? used : players.length,
    capacity: Number.isFinite(capacity) ? capacity : 8,
    mods: [...new Set(mods)].slice(0, 8),
    modCount: mods.length,
    lastCheckedAt: new Date().toISOString()
  };
}

function buildFarmStatusEmbed(status = latestStatus) {
  if (!process.env.FS25_STATS_URL) {
    return new EmbedBuilder()
      .setTitle(STATUS_TITLE)
      .setColor(0x9b9b9b)
      .setDescription('Live game telemetry is not configured yet. The Discord bot is online, but the FS25 stats feed has not been connected.')
      .addFields({ name: 'Server address', value: process.env.FS25_SERVER_IP || 'Not configured', inline: true })
      .setFooter({ text: 'Connect the GIANTS Web API XML feed to enable live player counts.' });
  }

  if (!status || status.state !== 'online') {
    const checking = status?.state === 'checking';
    return new EmbedBuilder()
      .setTitle(STATUS_TITLE)
      .setColor(checking ? 0x9b9b9b : 0xd98b22)
      .setDescription(checking
        ? '⏳ The FS25 stats feed is being checked for the first time.'
        : '⚠️ The FS25 stats feed is currently unreachable. This does not prove the game server is offline; check the Web API connection.')
      .addFields(
        { name: 'Server address', value: process.env.FS25_SERVER_IP || 'Configured', inline: true },
        { name: 'Last check', value: status?.lastCheckedAt ? new Date(status.lastCheckedAt).toLocaleString('en-US', { timeZone: 'UTC' }) + ' UTC' : 'Not checked yet', inline: true }
      )
      .setFooter({ text: 'Brandon Farm Assistant • Automatic status checks' });
  }

  const modsText = status.mods?.length
    ? status.mods.join('\n').slice(0, 900)
    : (status.modCount ? status.modCount + ' active mods detected' : 'No mod list returned by the feed');

  return new EmbedBuilder()
    .setTitle(STATUS_TITLE)
    .setColor(0x4d8b35)
    .setDescription('🟢 **Online**')
    .addFields(
      { name: 'Players', value: status.players + '/' + status.capacity, inline: true },
      { name: 'Map', value: status.map || 'Unknown', inline: true },
      { name: 'Game version', value: status.version || 'Unknown', inline: true },
      { name: 'Server', value: status.serverName || "Brandon's Farming Community", inline: true },
      { name: 'Active mods', value: String(status.modCount ?? status.mods?.length ?? 0), inline: true },
      { name: 'Mod list', value: modsText, inline: false }
    )
    .setFooter({ text: 'Updated ' + new Date(status.lastCheckedAt).toLocaleString('en-US', { timeZone: 'UTC' }) + ' UTC • Checks every minute' });
}

function statusChannel(guild) {
  const configured = process.env.SERVER_STATUS_CHANNEL_ID || process.env.SERVER_INFO_CHANNEL_ID;
  return (configured ? guild.channels.cache.get(configured) : null)
    || guild.channels.cache.find(c => c.name === '📡・server-info' && c.isTextBased());
}

async function ensureServerInfoAccess(guild, client, approvedRole) {
  const channel = (process.env.SERVER_INFO_CHANNEL_ID ? guild.channels.cache.get(process.env.SERVER_INFO_CHANNEL_ID) : null)
    || guild.channels.cache.find(c => c.name === '📡・server-info' && c.isTextBased());
  if (!channel || !channel.isTextBased()) return;

  const reason = 'Restrict FS25 server details to approved farmers and staff';
  await channel.permissionOverwrites.edit(guild.roles.everyone, {
    ViewChannel: false,
    SendMessages: false
  }, { reason });
  await channel.permissionOverwrites.edit(approvedRole, {
    ViewChannel: true,
    ReadMessageHistory: true,
    SendMessages: false
  }, { reason });

  for (const role of guild.roles.cache.filter(r => STAFF_REVIEW_ROLES.includes(r.name)).values()) {
    await channel.permissionOverwrites.edit(role, {
      ViewChannel: true,
      ReadMessageHistory: true,
      SendMessages: true
    }, { reason });
  }
  await channel.permissionOverwrites.edit(client.user.id, {
    ViewChannel: true,
    ReadMessageHistory: true,
    SendMessages: true,
    EmbedLinks: true
  }, { reason });
}

async function getOrCreateApprovedRole(guild) {
  let role = guild.roles.cache.find(r => r.name === 'Approved Farmer');
  if (!role) {
    role = await guild.roles.create({
      name: 'Approved Farmer',
      permissions: [],
      color: 0x4d8b35,
      reason: 'Create the approved farmer access role'
    });
  }
  return role;
}

async function updateStatusMessage(client) {
  const guildId = process.env.GUILD_ID;
  const guild = guildId ? client.guilds.cache.get(guildId) : client.guilds.cache.first();
  if (!guild) return;

  const channel = statusChannel(guild);
  if (!channel || !channel.isTextBased()) {
    console.warn('FS25 status channel not found; set SERVER_STATUS_CHANNEL_ID or SERVER_INFO_CHANNEL_ID.');
    return;
  }

  let message = statusMessageId ? await channel.messages.fetch(statusMessageId).catch(() => null) : null;
  if (!message) {
    const recent = await channel.messages.fetch({ limit: 50 }).catch(() => null);
    message = recent?.find(m => m.author.id === client.user.id && m.embeds.some(e => e.title === STATUS_TITLE)) || null;
  }

  const payload = { embeds: [buildFarmStatusEmbed()] };
  if (message) {
    await message.edit(payload);
    statusMessageId = message.id;
  } else {
    const created = await channel.send(payload);
    statusMessageId = created.id;
  }
}

async function pollFs25Server(client) {
  const feedUrl = process.env.FS25_STATS_URL;
  if (!feedUrl) return;

  try {
    const parsedUrl = new URL(feedUrl);
    if (parsedUrl.protocol !== 'https:') throw new Error('The FS25 stats feed must use HTTPS.');
    const response = await fetch(parsedUrl, { signal: AbortSignal.timeout(10000), headers: { accept: 'application/xml,text/xml' } });
    if (!response.ok) throw new Error('FS25 stats feed returned HTTP ' + response.status + '.');
    const xml = await response.text();
    if (xml.length > 1_000_000) throw new Error('FS25 stats feed response was unexpectedly large.');
    latestStatus = parseFs25Xml(xml);
  } catch (error) {
    latestStatus = { state: 'unreachable', lastCheckedAt: new Date().toISOString() };
    console.error('FS25 status check failed:', error.message);
  }

  const newState = latestStatus.state;
  await updateStatusMessage(client).catch(error => console.error('FS25 Discord status update failed:', error.message));

  if (previousState && previousState !== newState) {
    const guildId = process.env.GUILD_ID;
    const guild = guildId ? client.guilds.cache.get(guildId) : client.guilds.cache.first();
    const channel = guild ? statusChannel(guild) : null;
    if (channel) {
      const text = newState === 'online'
        ? '🟢 Brandon’s FS25 server stats feed is responding again.'
        : '🟠 Brandon’s FS25 server stats feed is unreachable. Please check the server connection.';
      await channel.send({ content: text }).catch(error => console.error('FS25 transition notice failed:', error.message));
    }
  }
  previousState = newState;
}

function startFarmStatusMonitor(client) {
  if (monitorStarted || !process.env.FS25_STATS_URL) return;
  monitorStarted = true;
  const interval = Math.max(30000, Math.min(300000, Number(process.env.FS25_POLL_INTERVAL_MS) || 60000));
  pollFs25Server(client);
  const timer = setInterval(() => pollFs25Server(client), interval);
  timer.unref?.();
  console.log('FS25 live status monitor started; interval=' + interval + 'ms.');
}

function isApplicationReviewer(member) {
  if (member.permissions?.has(PermissionFlagsBits.ManageGuild)) return true;
  return member.roles?.cache?.some(role => STAFF_REVIEW_ROLES.includes(role.name)) || false;
}

async function submitFarmerApplication(interaction, client) {
  const guild = interaction.guild;
  if (!guild) return interaction.reply({ content: 'Applications can only be submitted inside the community Discord.', ephemeral: true });
  if (!interaction.options.getBoolean('rules_agreed', true)) {
    return interaction.reply({ content: 'You must agree to the community rules before applying.', ephemeral: true });
  }

  const existing = guild.channels.cache.find(channel =>
    channel.type === ChannelType.GuildText && channel.topic === 'farm-application-owner:' + interaction.user.id
  );
  if (existing) return interaction.reply({ content: 'You already have an application awaiting review: ' + existing, ephemeral: true });

  const approvedRole = await getOrCreateApprovedRole(guild);
  await ensureServerInfoAccess(guild, client, approvedRole);

  const safeName = interaction.user.username.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 18) || 'farmer';
  const category = guild.channels.cache.find(channel =>
    channel.type === ChannelType.GuildCategory && channel.name === '🎟️ COMMUNITY SUPPORT'
  );
  const staffRoles = guild.roles.cache.filter(role => STAFF_REVIEW_ROLES.includes(role.name));
  const overwrites = [
    { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
    { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
    { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageRoles, PermissionFlagsBits.EmbedLinks] },
    ...staffRoles.map(role => ({ id: role.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] }))
  ];

  const channel = await guild.channels.create({
    name: 'application-' + safeName + '-' + Date.now().toString().slice(-5),
    type: ChannelType.GuildText,
    ...(category ? { parent: category.id } : {}),
    topic: 'farm-application-owner:' + interaction.user.id,
    permissionOverwrites: overwrites,
    reason: 'Private farmer application submitted by ' + interaction.user.tag
  });

  const embed = new EmbedBuilder()
    .setTitle('🌾 New Farmer Application')
    .setColor(0xd9a441)
    .setDescription('A new community member has applied to join Brandon’s Farming Community.')
    .addFields(
      { name: 'Applicant', value: interaction.user.tag + ' (' + interaction.user.id + ')', inline: false },
      { name: 'Platform', value: interaction.options.getString('platform', true), inline: true },
      { name: 'FS25 experience', value: interaction.options.getString('experience', true), inline: false },
      { name: 'Availability', value: interaction.options.getString('availability', true), inline: false },
      { name: 'Preferred play style', value: interaction.options.getString('play_style', true), inline: false },
      { name: 'Community rules', value: 'Agreed', inline: true }
    )
    .setFooter({ text: 'Management review required • Approval grants the Approved Farmer role' });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('farmapp:approve:' + interaction.user.id).setLabel('Approve Farmer').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('farmapp:deny:' + interaction.user.id).setLabel('Decline').setStyle(ButtonStyle.Danger)
  );

  const staffMentions = staffRoles.map(role => '<@&' + role.id + '>').join(' ');
  await channel.send({ content: '<@' + interaction.user.id + '> ' + staffMentions + ' • A new farmer application is ready for management review.', allowedMentions: { users: [interaction.user.id], roles: staffRoles.map(role => role.id) }, embeds: [embed], components: [row] });
  return interaction.reply({ content: 'Your application has been submitted privately: ' + channel + '. Management will review it.', ephemeral: true });
}

async function handleFarmerApplicationButton(interaction) {
  if (!interaction.isButton() || !interaction.customId.startsWith('farmapp:')) return false;
  const [, action, applicantId] = interaction.customId.split(':');
  if (!['approve', 'deny'].includes(action) || !interaction.guild || interaction.channel?.topic !== 'farm-application-owner:' + applicantId) {
    await interaction.reply({ content: 'This application action is invalid or the application channel does not match.', ephemeral: true });
    return true;
  }

  const reviewer = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
  if (!reviewer || !isApplicationReviewer(reviewer)) {
    await interaction.reply({ content: 'Only farm management can review applications.', ephemeral: true });
    return true;
  }

  await interaction.deferReply({ ephemeral: true });
  const applicant = await interaction.guild.members.fetch(applicantId).catch(() => null);
  if (action === 'approve' && !applicant) {
    await interaction.editReply('The applicant is no longer in the Discord server, so no role was assigned.');
    return true;
  }

  if (action === 'approve') {
    const role = await getOrCreateApprovedRole(interaction.guild);
    await ensureServerInfoAccess(interaction.guild, interaction.client, role);
    await applicant.roles.add(role, 'Farmer application approved by ' + interaction.user.tag);
  }

  const original = interaction.message.embeds[0];
  const embed = original ? EmbedBuilder.from(original) : new EmbedBuilder().setTitle('Farmer Application');
  embed.setColor(action === 'approve' ? 0x4d8b35 : 0xb33a3a)
    .setTitle(action === 'approve' ? '✅ Farmer Application Approved' : '❌ Farmer Application Declined')
    .addFields({ name: 'Reviewed by', value: interaction.user.tag, inline: true });
  const disabledRows = interaction.message.components.map(row =>
    new ActionRowBuilder().addComponents(...row.components.map(component => ButtonBuilder.from(component).setDisabled(true)))
  );
  await interaction.message.edit({ embeds: [embed], components: disabledRows });
  await interaction.channel.setTopic('farm-application-reviewed:' + applicantId + ':' + action, 'Farmer application reviewed by ' + interaction.user.tag);
  await interaction.editReply(action === 'approve'
    ? 'Application approved. The Approved Farmer role has been assigned.'
    : 'Application marked as declined. No access role was assigned.');
  return true;
}

function getLatestFarmStatus() {
  if (!process.env.FS25_STATS_URL) return { state: 'not_configured' };
  return latestStatus || { state: 'checking' };
}

module.exports = {
  buildFarmStatusEmbed,
  getLatestFarmStatus,
  handleFarmerApplicationButton,
  startFarmStatusMonitor,
  submitFarmerApplication
};
