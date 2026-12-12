const {SlashCommandBuilder,PermissionFlagsBits}=require('discord.js');
module.exports.commands=[
new SlashCommandBuilder().setName('setup-farm').setDescription('Create missing community layout items').setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
new SlashCommandBuilder().setName('farm-help').setDescription('Farm Assistant help'),
new SlashCommandBuilder().setName('farm-info').setDescription('Community information'),
new SlashCommandBuilder().setName('suggest').setDescription('Submit a suggestion').addStringOption(o=>o.setName('idea').setDescription('Suggestion').setRequired(true).setMaxLength(1000)),
new SlashCommandBuilder().setName('farm-announce').setDescription('Post announcement').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild).addStringOption(o=>o.setName('message').setDescription('Message').setRequired(true).setMaxLength(1900)),
new SlashCommandBuilder().setName('farm-poll').setDescription('Create poll').addStringOption(o=>o.setName('question').setDescription('Question').setRequired(true)).addStringOption(o=>o.setName('option_a').setDescription('Choice A').setRequired(true)).addStringOption(o=>o.setName('option_b').setDescription('Choice B').setRequired(true)),
new SlashCommandBuilder().setName('ticket').setDescription('Open support ticket').addStringOption(o=>o.setName('reason').setDescription('Reason').setRequired(true).setMaxLength(500)),
new SlashCommandBuilder().setName('ticket-close').setDescription('Close ticket').setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
new SlashCommandBuilder().setName('farm-server').setDescription('Post FS25 server details').addStringOption(o=>o.setName('details').setDescription('Server details').setRequired(true).setMaxLength(1000)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
new SlashCommandBuilder().setName('farm-mod').setDescription('Share mod URL').addStringOption(o=>o.setName('name').setDescription('Mod name').setRequired(true)).addStringOption(o=>o.setName('url').setDescription('HTTP URL').setRequired(true)),
new SlashCommandBuilder().setName('farm-status').setDescription('FS25 server status explanation')
].map(c=>c.toJSON());