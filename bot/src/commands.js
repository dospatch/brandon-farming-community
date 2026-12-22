const {SlashCommandBuilder,PermissionFlagsBits}=require('discord.js');

const commands=[
  new SlashCommandBuilder().setName('setup-farm').setDescription('Create or repair the community layout').setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('farm-audit').setDescription('Audit farming server channels, roles, and privacy (Administrator)').setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('farm-help').setDescription('Show the Farm Assistant commands'),
  new SlashCommandBuilder().setName('farm-info').setDescription('Publish community information')
    .addStringOption(o=>o.setName('tagline').setDescription('Community slogan').setRequired(true).setMaxLength(250))
    .addStringOption(o=>o.setName('invite').setDescription('Discord invite link').setRequired(true).setMaxLength(250)),
  new SlashCommandBuilder().setName('farm-welcome').setDescription('Post a customizable community welcome message').addStringOption(o=>o.setName('title').setDescription('Your welcome title').setRequired(false).setMaxLength(250)).addStringOption(o=>o.setName('message').setDescription('Your welcome details').setRequired(false).setMaxLength(1800)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder().setName('farm-rules').setDescription('Post customizable community rules').addStringOption(o=>o.setName('title').setDescription('Your rules title').setRequired(false).setMaxLength(250)).addStringOption(o=>o.setName('rules').setDescription('Enter your rules/details').setRequired(false).setMaxLength(1800)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder().setName('suggest').setDescription('Submit a community suggestion').addStringOption(o=>o.setName('idea').setDescription('Your suggestion').setRequired(true).setMaxLength(1000)),
  new SlashCommandBuilder().setName('farm-announce').setDescription('Post a community announcement').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild).addStringOption(o=>o.setName('message').setDescription('Announcement text').setRequired(true).setMaxLength(1900)),
  new SlashCommandBuilder().setName('farm-poll').setDescription('Create a two-choice community poll').addStringOption(o=>o.setName('question').setDescription('Poll question').setRequired(true).setMaxLength(250)).addStringOption(o=>o.setName('option_a').setDescription('Choice A').setRequired(true).setMaxLength(100)).addStringOption(o=>o.setName('option_b').setDescription('Choice B').setRequired(true).setMaxLength(100)),
  new SlashCommandBuilder().setName('ticket').setDescription('Open a private support ticket').addStringOption(o=>o.setName('reason').setDescription('What do you need help with?').setRequired(true).setMaxLength(500)),
  new SlashCommandBuilder().setName('ticket-close').setDescription('Close the current support ticket').setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('farm-server').setDescription('Post FS25 multiplayer server details').addStringOption(o=>o.setName('details').setDescription('Map, server settings, crossplay, and other details').setRequired(true).setMaxLength(1800)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder().setName('farm-applications').setDescription('View pending farmer applications (staff only)'),
  new SlashCommandBuilder().setName('farm-apply').setDescription('Submit a private application to become an approved farmer')
    .addStringOption(o=>o.setName('platform').setDescription('Your gaming platform').setRequired(true).addChoices({name:'PC',value:'PC'},{name:'PlayStation',value:'PlayStation'},{name:'Xbox',value:'Xbox'}))
    .addStringOption(o=>o.setName('experience').setDescription('Tell us about your FS25 experience').setRequired(true).setMaxLength(500))
    .addStringOption(o=>o.setName('availability').setDescription('When can you usually play?').setRequired(true).setMaxLength(300))
    .addStringOption(o=>o.setName('play_style').setDescription('Solo farming, teamwork, roleplay, etc.').setRequired(true).setMaxLength(300))
    .addBooleanOption(o=>o.setName('rules_agreed').setDescription('I have read and agree to the community rules').setRequired(true)),
  new SlashCommandBuilder().setName('farm-mod').setDescription('Share a Farming Simulator mod link').addStringOption(o=>o.setName('name').setDescription('Mod name').setRequired(true).setMaxLength(100)).addStringOption(o=>o.setName('url').setDescription('Full mod webpage URL').setRequired(true).setMaxLength(500)).addStringOption(o=>o.setName('details').setDescription('Your own mod details or compatibility notes').setRequired(false).setMaxLength(1000)),
  new SlashCommandBuilder().setName('farm-status').setDescription('Check the Farm Assistant, Discord, and live FS25 server status')
].map(c=>c.toJSON());

module.exports={commands};
