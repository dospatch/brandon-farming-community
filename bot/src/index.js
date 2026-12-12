require('dotenv').config();
const http=require('node:http');
const {Client,GatewayIntentBits,PermissionFlagsBits,ChannelType,EmbedBuilder}=require('discord.js');
const {setup,staffNames}=require('./layout');
const {commands}=require('./commands');
const {REST,Routes}=require('discord.js');

const port=Number(process.env.PORT)||10000;
const healthServer=http.createServer((req,res)=>{
 if(req.url==='/health'||req.url==='/'){
  const body=JSON.stringify({status:'ok',service:'Brandon Farm Assistant',discord:client.isReady()?'connected':'connecting'});
  res.writeHead(200,{'content-type':'application/json','content-length':Buffer.byteLength(body)});
  return res.end(body);
 }
 res.writeHead(404,{'content-type':'application/json'});
 res.end(JSON.stringify({error:'Not found'}));
});
healthServer.listen(port,'0.0.0.0',()=>console.log('Health server listening on port '+port));

const client=new Client({intents:[GatewayIntentBits.Guilds]});
client.once('clientReady',async()=>{
 console.log('Brandon Farm Assistant online: '+client.user.tag);
 if(process.env.CLIENT_ID&&process.env.GUILD_ID){
  try{await new REST({version:'10'}).setToken(process.env.DISCORD_TOKEN).put(Routes.applicationGuildCommands(process.env.CLIENT_ID,process.env.GUILD_ID),{body:commands});console.log('Guild slash commands registered automatically.');}
  catch(e){console.error('Slash command registration failed:',e);}
 }else console.warn('CLIENT_ID or GUILD_ID missing; slash command registration skipped.');
});
client.on('interactionCreate',async i=>{
 if(!i.isChatInputCommand())return;
 try{
  const g=i.guild;
  const reply=(content,ephemeral=true)=>i.reply({content,ephemeral});
  switch(i.commandName){
   case 'setup-farm':
    if(!i.memberPermissions.has(PermissionFlagsBits.Administrator))return reply('Administrator permission required.');
    await i.deferReply({ephemeral:true});return i.editReply(await setup(g));
   case 'farm-help':return reply('Commands: /setup-farm /farm-help /farm-info /suggest /farm-announce /farm-poll /ticket /ticket-close /farm-server /farm-mod /farm-status');
   case 'farm-info':return i.reply({embeds:[new EmbedBuilder().setTitle('Brandon’s Farming Community 🚜').setDescription('Real Farming. Big Dreams. One Farm at a Time.\\nhttps://discord.gg/pGByTceqx5').setColor(0x4d8b35)]});
   case 'suggest':{const c=g.channels.cache.find(x=>x.name==='💡・suggestions')||i.channel;const m=await c.send({embeds:[new EmbedBuilder().setTitle('Suggestion').setDescription(i.options.getString('idea')).setFooter({text:i.user.tag}).setColor(0x4d8b35)]});await m.react('👍');await m.react('👎');return reply('Suggestion submitted!');}
   case 'farm-announce':{const c=process.env.ANNOUNCEMENTS_CHANNEL_ID?g.channels.cache.get(process.env.ANNOUNCEMENTS_CHANNEL_ID):g.channels.cache.find(x=>x.name==='📢・announcements');if(!c)return reply('Announcements channel not found.');await c.send({embeds:[new EmbedBuilder().setTitle('🌾 Community Announcement').setDescription(i.options.getString('message')).setColor(0x4d8b35)]});return reply('Announcement posted.');}
   case 'farm-poll':{const m=await i.channel.send({embeds:[new EmbedBuilder().setTitle(i.options.getString('question')).addFields({name:'🇦',value:i.options.getString('option_a'),inline:true},{name:'🇧',value:i.options.getString('option_b'),inline:true}).setColor(0x4d8b35)]});await m.react('🇦');await m.react('🇧');return reply('Poll created.');}
   case 'ticket':{
    const safe=i.user.username.toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,18)||'member';
    const cat=g.channels.cache.find(c=>c.name==='🎟️ COMMUNITY SUPPORT'&&c.type===ChannelType.GuildCategory);
    const staff=g.roles.cache.filter(r=>staffNames.includes(r.name));
    const overwrites=[{id:g.roles.everyone.id,deny:[PermissionFlagsBits.ViewChannel]},{id:i.user.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]},{id:client.user.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.ManageChannels]},...staff.map(role=>({id:role.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]}))];
    const ch=await g.channels.create({name:'ticket-'+safe,type:ChannelType.GuildText,parent:cat?.id,permissionOverwrites:overwrites,reason:'Private support ticket'});
    await ch.send('Ticket opened by '+i.user+'; reason: '+i.options.getString('reason')+'. Moderators, farm managers, and administrators may use /ticket-close.');
    return reply('Private ticket created: '+ch);
   }
   case 'ticket-close':
    if(!i.channel.name.startsWith('ticket-'))return reply('Run this inside a ticket channel.');
    if(!i.memberPermissions.has(PermissionFlagsBits.ManageChannels))return reply('Only moderators, farm managers, or administrators can close tickets.');
    await i.reply({content:'Closing ticket.',ephemeral:true});return i.channel.delete('Ticket closed');
   case 'farm-server':return i.reply({embeds:[new EmbedBuilder().setTitle('FS25 Multiplayer Server').setDescription(i.options.getString('details')).setColor(0x4d8b35)]});
   case 'farm-mod':{const url=i.options.getString('url');if(!url.startsWith('http://')&&!url.startsWith('https://'))return reply('Enter a valid HTTP(S) URL.');return i.reply({embeds:[new EmbedBuilder().setTitle(i.options.getString('name')).setURL(url).setDescription('Shared FS25 mod. Verify compatibility and trusted source.').setColor(0x4d8b35)]});}
   case 'farm-status':return reply('Live server telemetry is not connected yet; it needs a dedicated-server endpoint/API.');
  }
 }catch(e){console.error(e);if(i.replied||i.deferred)await i.followUp({content:'Command failed; inspect Render logs.',ephemeral:true}).catch(()=>{});else await i.reply({content:'Command failed; inspect Render logs.',ephemeral:true}).catch(()=>{});}
});
client.login(process.env.DISCORD_TOKEN);
