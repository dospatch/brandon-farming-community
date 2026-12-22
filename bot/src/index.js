require('dotenv').config();
const http=require('node:http');
const {Client,GatewayIntentBits,PermissionFlagsBits,ChannelType,EmbedBuilder,AttachmentBuilder,REST,Routes}=require('discord.js');
const {setup,staffNames,auditServer}=require('./layout');
const {commands}=require('./commands');
const {buildFarmStatusEmbed,getLatestFarmStatus,handleFarmerApplicationButton,startFarmStatusMonitor,submitFarmerApplication}=require('./fs25');

const port=Number(process.env.PORT)||10000;
const client=new Client({intents:[GatewayIntentBits.Guilds]});

const healthServer=http.createServer((req,res)=>{
  if(req.url==='/health'||req.url==='/'){
    const body=JSON.stringify({status:'ok',service:'Brandon Farm Assistant',discord:client.isReady()?'connected':'connecting',fs25:process.env.FS25_STATS_URL?'configured':'not_configured'});
    res.writeHead(200,{'content-type':'application/json','content-length':Buffer.byteLength(body)});
    return res.end(body);
  }
  res.writeHead(404,{'content-type':'application/json'});
  res.end(JSON.stringify({error:'Not found'}));
});
healthServer.listen(port,'0.0.0.0',()=>console.log('Health server listening on port '+port));

client.once('clientReady',async()=>{
  console.log('Brandon Farm Assistant online: '+client.user.tag);
  if(process.env.CLIENT_ID&&process.env.GUILD_ID&&process.env.DISCORD_TOKEN){
    try{
      await new REST({version:'10'}).setToken(process.env.DISCORD_TOKEN)
        .put(Routes.applicationGuildCommands(process.env.CLIENT_ID,process.env.GUILD_ID),{body:commands});
      console.log('Guild slash commands registered automatically.');
    }catch(e){console.error('Slash command registration failed:',e);}
  }else console.warn('CLIENT_ID, GUILD_ID, or DISCORD_TOKEN missing; slash command registration skipped.');
  startFarmStatusMonitor(client);
});

const reply=(i,content,ephemeral=true)=>i.reply({content,ephemeral});
const findChannel=(guild,envName,channelName)=>{
  const configured=process.env[envName];
  return (configured?guild.channels.cache.get(configured):null)
    ||guild.channels.cache.find(c=>c.name===channelName&&c.isTextBased());
};

client.on('interactionCreate',async i=>{
  if(i.isButton()){
    try{
      if(await handleFarmerApplicationButton(i))return;
    }catch(e){
      console.error('Farmer application review failed:',e);
      if(i.replied||i.deferred)await i.followUp({content:'The application review could not be completed. Check bot permissions and logs.',ephemeral:true}).catch(()=>{});
      else await i.reply({content:'The application review could not be completed. Check bot permissions and logs.',ephemeral:true}).catch(()=>{});
      return;
    }
  }
  if(!i.isChatInputCommand())return;
  try{
    const g=i.guild;
    if(!g)return reply(i,'This command can only be used inside the community Discord server.');
    switch(i.commandName){
      case 'setup-farm':{
        if(!i.memberPermissions?.has(PermissionFlagsBits.Administrator))return reply(i,'Administrator permission is required.');
        await i.deferReply({ephemeral:true});
        return i.editReply(await setup(g));
      }
      case 'farm-audit':{
        if(!i.memberPermissions?.has(PermissionFlagsBits.Administrator))return reply(i,'Administrator permission is required.');
        const report=auditServer(g);
        const status=report.issueCount===0?'✅ Audit passed — no layout issues detected.':'⚠️ Audit found '+report.issueCount+' issue(s).';
        const details=report.issues.length?report.issues.map((issue,index)=>(index+1)+'. '+issue).join('\n'):'All required roles, categories, channels, and checked privacy/sync settings passed.';
        const embed=new EmbedBuilder().setTitle('🌾 Farming Community Server Audit').setColor(report.issueCount===0?0x4d8b35:0xd98b22)
          .setDescription(status+'\n\n**Expected:** '+report.expectedCategories+' categories · '+report.expectedChannels+' channels\n**Issues:** '+report.issueCount+'\n\n'+details.slice(0,3900));
        return i.reply({embeds:[embed],ephemeral:true});
      }
      case 'farm-help':
        return reply(i,'**Brandon Farm Assistant Commands**\n/setup-farm — create or repair the server layout (Administrator)\n/farm-audit — inspect server layout, roles, and privacy (Administrator)\n/farm-info — publish your custom slogan and invite\n/farm-welcome — post welcome; optional custom title/message\n/farm-rules — post rules; optional custom title/rules text\n/farm-server — post your custom FS25 server details\n/farm-status — check bot, Discord, and live FS25 status\n/farm-apply — submit a private farmer application for management review\n/farm-applications — view pending farmer applications (staff only)\n/farm-announce — post an announcement (Manage Server)\n/farm-poll — create a two-choice poll\n/suggest — submit an idea\n/ticket — open private support\n/ticket-close — close a ticket (Manage Channels)\n/farm-mod — share a mod webpage with optional custom details');
      case 'farm-apply':
        return submitFarmerApplication(i,client);
      case 'farm-applications':{
        const staffReviewer=['Farm Manager','Moderator','Administrator'];
        const member=i.member;
        const canReview=i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)
          ||member?.roles?.cache?.some(role=>staffReviewer.includes(role.name));
        if(!canReview)return reply(i,'Only farm management can view pending applications.');
        const pending=g.channels.cache.filter(channel=>
          channel.type===ChannelType.GuildText
          &&typeof channel.topic==='string'
          &&channel.topic.startsWith('farm-application-owner:')
        );
        const entries=[...pending.values()].sort((a,b)=>a.createdTimestamp-b.createdTimestamp);
        const shown=entries.slice(0,20).map((channel,index)=>{
          const applicantId=channel.topic.slice('farm-application-owner:'.length);
          return (index+1)+'. '+channel+' — applicant <@'+applicantId+'>';
        });
        const embed=new EmbedBuilder()
          .setTitle('🌾 Pending Farmer Applications')
          .setColor(0x4d8b35)
          .setDescription(shown.length?shown.join('\\n'):'There are no applications awaiting review.')
          .setFooter({text:entries.length+' pending application(s)'+(entries.length>20?' • Showing first 20':'')});
        return i.reply({embeds:[embed],ephemeral:true});
      }
      case 'farm-welcome':{
        if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return reply(i,'Manage Server permission is required.');
        const channel=findChannel(g,'WELCOME_CHANNEL_ID','👋・welcome');
        if(!channel)return reply(i,'Welcome channel was not found. Run /setup-farm or set WELCOME_CHANNEL_ID.');
        const embed=new EmbedBuilder().setTitle(i.options.getString('title')?.trim()||'🌾 Welcome to Brandon’s Farming Community!').setDescription(i.options.getString('message')?.trim()||'**Real Farming. Big Dreams. One Farm at a Time.**\n\nWelcome, farmer! We’re glad you joined our Farming Simulator 25 community.\n\n🚜 Introduce yourself and tell us what you like to farm.\n🌱 Share your farm builds, screenshots, maps, and mods.\n🤝 Be kind, respectful, and help fellow farmers.\n📜 Please read the community rules before chatting.\n🎟️ Need help? Open a support ticket.\n\nHave fun, and let’s grow together!').setColor(0x4d8b35);
        await channel.send({embeds:[embed]});
        return reply(i,'Welcome message posted in '+channel+'.');
      }
      case 'farm-rules':{
        if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return reply(i,'Manage Server permission is required.');
        const channel=findChannel(g,'RULES_CHANNEL_ID','📜・rules');
        if(!channel)return reply(i,'Rules channel was not found. Run /setup-farm or set RULES_CHANNEL_ID.');
        const embed=new EmbedBuilder().setTitle(i.options.getString('title')?.trim()||'📜 Brandon’s Farming Community Rules').setDescription(i.options.getString('rules')?.trim()||'Please follow these rules to keep our farm friendly and fun:\n\n**1. Be respectful.** Treat every member with kindness; no harassment, hate, or personal attacks.\n**2. Keep it appropriate.** No explicit, threatening, or harmful content.\n**3. Stay on topic.** Use the right channels for FS25, mods, maps, multiplayer, and support.\n**4. Share safe and honest links.** Avoid scams, malicious downloads, and suspicious files.\n**5. Respect mod creators.** Follow creator permissions and platform rules; do not claim others’ work as your own.\n**6. No spam or advertising.** Ask staff before promoting unrelated content.\n**7. Follow staff directions.** Moderators may act to keep the community safe and welcoming.\n**8. Protect privacy.** Do not share personal information about yourself or others.\n\nBy participating, you agree to follow these guidelines. Have a great time farming!').setColor(0x4d8b35);
        await channel.send({embeds:[embed]});
        return reply(i,'Community rules posted in '+channel+'.');
      }
      case 'farm-info':{
        const tagline=i.options.getString('tagline',true).trim();
        const invite=i.options.getString('invite',true).trim();
        let inviteUrl;
        try{inviteUrl=new URL(invite);}catch{return reply(i,'Please enter a valid Discord invite URL, such as https://discord.gg/yourcode.');}
        if(!['http:','https:'].includes(inviteUrl.protocol)||!inviteUrl.hostname.toLowerCase().includes('discord.gg')&&!inviteUrl.hostname.toLowerCase().includes('discord.com'))
          return reply(i,'Please enter a valid Discord invite URL, such as https://discord.gg/yourcode.');
        const embed=new EmbedBuilder().setTitle('Brandon’s Farming Community 🌾').setDescription(tagline+'\n\nJoin our community: '+invite).setColor(0x4d8b35);
        const channel=findChannel(g,'COMMUNITY_INFO_CHANNEL_ID','📌・community-info')||i.channel;
        await channel.send({embeds:[embed]});
        return reply(i,'Community information posted in '+channel+'.');
      }
      case 'suggest':{
        const channel=findChannel(g,'SUGGESTIONS_CHANNEL_ID','💡・suggestions')||i.channel;
        const msg=await channel.send({embeds:[new EmbedBuilder().setTitle('💡 Community Suggestion').setDescription(i.options.getString('idea',true)).setFooter({text:'Submitted by '+i.user.tag}).setColor(0x4d8b35)]});
        await msg.react('👍');await msg.react('👎');
        return reply(i,'Your suggestion has been submitted.');
      }
      case 'farm-announce':{
        if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return reply(i,'Manage Server permission is required.');
        const channel=findChannel(g,'ANNOUNCEMENTS_CHANNEL_ID','📢・announcements');
        if(!channel)return reply(i,'Announcements channel was not found. Run /setup-farm or set ANNOUNCEMENTS_CHANNEL_ID.');
        await channel.send({embeds:[new EmbedBuilder().setTitle('🌾 Community Announcement').setDescription(i.options.getString('message',true)).setColor(0x4d8b35)]});
        return reply(i,'Announcement posted in '+channel+'.');
      }
      case 'farm-poll':{
        const msg=await i.channel.send({embeds:[new EmbedBuilder().setTitle(i.options.getString('question',true)).addFields({name:'🇦 Choice A',value:i.options.getString('option_a',true),inline:true},{name:'🇧 Choice B',value:i.options.getString('option_b',true),inline:true}).setColor(0x4d8b35)]});
        await msg.react('🇦');await msg.react('🇧');
        return reply(i,'Poll created.');
      }
      case 'ticket':{
        const existing=g.channels.cache.find(c=>c.type===ChannelType.GuildText&&c.topic==='farm-ticket-owner:'+i.user.id);
        if(existing)return reply(i,'You already have an open support ticket: '+existing);
        const safe=i.user.username.toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,18)||'member';
        const cat=g.channels.cache.find(c=>c.name==='🎟️ COMMUNITY SUPPORT'&&c.type===ChannelType.GuildCategory);
        const staff=g.roles.cache.filter(r=>staffNames.includes(r.name));
        const overwrites=[
          {id:g.roles.everyone.id,deny:[PermissionFlagsBits.ViewChannel]},
          {id:i.user.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]},
          {id:client.user.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.ManageChannels,PermissionFlagsBits.AttachFiles]},
          ...staff.map(role=>({id:role.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]}))
        ];
        const ch=await g.channels.create({name:'ticket-'+safe,type:ChannelType.GuildText,parent:cat?.id,topic:'farm-ticket-owner:'+i.user.id,permissionOverwrites:overwrites,reason:'Private support ticket'});
        await ch.send({content:'Ticket opened by '+i.user+'\n**Reason:** '+i.options.getString('reason',true)+'\nStaff can assist here. Use /ticket-close when the issue is resolved.'});
        return reply(i,'Private ticket created: '+ch);
      }
      case 'ticket-close':{
        if(!i.channel||!i.channel.name.startsWith('ticket-'))return reply(i,'Run /ticket-close inside a ticket channel.');
        if(!i.memberPermissions?.has(PermissionFlagsBits.ManageChannels))return reply(i,'Manage Channels permission is required to close tickets.');
        await i.deferReply({ephemeral:true});
        const logChannel=findChannel(g,'LOG_CHANNEL_ID','📋・mod-logs')||findChannel(g,'LOG_CHANNEL_ID','📝・staff-notes');
        if(!logChannel)return i.editReply('I could not find a staff log channel, so the ticket was left open to protect its transcript.');
        const lines=['Brandon Farming Community — Ticket Transcript','Channel: #'+i.channel.name,'Closed by: '+i.user.tag,'Created: '+i.channel.createdAt.toISOString(),''];
        let before;
        for(let page=0;page<10;page++){
          const batch=await i.channel.messages.fetch({limit:100,...(before?{before}:{})});
          if(!batch.size)break;
          const ordered=[...batch.values()].sort((a,b)=>a.createdTimestamp-b.createdTimestamp);
          for(const m of ordered){
            const body=(m.content||'').replace(/\n/g,' ');
            const files=m.attachments.map(a=>a.url).join(' ');
            lines.push('['+m.createdAt.toISOString()+'] '+m.author.tag+': '+body+(files?' | Attachments: '+files:''));
          }
          before=batch.last().id;
          if(batch.size<100)break;
        }
        const transcript=Buffer.from(lines.join('\n'),'utf8');
        const file=new AttachmentBuilder(transcript,{name:i.channel.name+'-transcript.txt'});
        await logChannel.send({content:'📁 **Ticket transcript archived** — '+i.channel.name+' (closed by '+i.user.tag+')',files:[file]});
        await i.editReply('Transcript archived in '+logChannel+'. Closing the ticket now.');
        return i.channel.delete('Ticket closed by '+i.user.tag);
      }
      case 'farm-server':{
        if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return reply(i,'Manage Server permission is required.');
        const channel=findChannel(g,'SERVER_INFO_CHANNEL_ID','📡・server-info')||i.channel;
        await channel.send({embeds:[new EmbedBuilder().setTitle('🚜 FS25 Multiplayer Server Details').setDescription(i.options.getString('details',true)).setColor(0x4d8b35)]});
        return reply(i,'FS25 server details posted in '+channel+'.');
      }
      case 'farm-mod':{
        const raw=i.options.getString('url',true).trim();
        let url;
        try{url=new URL(raw);}catch{return reply(i,'Enter a valid full mod webpage URL beginning with https://');}
        if(!['http:','https:'].includes(url.protocol))return reply(i,'Mod links must use HTTP or HTTPS.');
        return i.reply({embeds:[new EmbedBuilder().setTitle(i.options.getString('name',true)).setURL(url.toString()).setDescription(i.options.getString('details')?.trim()||'FS25 mod link shared. Check the source and game-version compatibility before installing.').setColor(0x4d8b35)]});
      }
      case 'farm-status':{
        const textChannels=g.channels.cache.filter(c=>c.type===ChannelType.GuildText).size;
        const categories=g.channels.cache.filter(c=>c.type===ChannelType.GuildCategory).size;
        const status=getLatestFarmStatus();
        const embed=new EmbedBuilder().setTitle('🌾 Brandon Farm Assistant Status').setColor(0x4d8b35)
          .addFields({name:'Discord Bot',value:'🟢 Online',inline:true},{name:'Community Server',value:g.name,inline:true},{name:'Members',value:String(g.memberCount??'Unavailable'),inline:true},{name:'Text Channels',value:String(textChannels),inline:true},{name:'Categories',value:String(categories),inline:true})
          .setDescription(status.state==='online'?'The bot, Discord, and FS25 live stats feed are responding.':status.state==='unreachable'?'The bot and Discord are online, but the FS25 stats feed is currently unreachable.':'The bot and Discord are reachable. FS25 live telemetry is '+(status.state==='not_configured'?'not configured yet.':'waiting for its first check.'));
        return i.reply({embeds:[embed,buildFarmStatusEmbed()],ephemeral:true});
      }
      default:
        return reply(i,'This command is not recognized. Run /farm-help.');
    }
  }catch(e){
    console.error('Command '+i.commandName+' failed:',e);
    const message='The command ran into a problem. Please check the bot permissions and Render logs.';
    if(i.replied||i.deferred)await i.followUp({content:message,ephemeral:true}).catch(()=>{});
    else await i.reply({content:message,ephemeral:true}).catch(()=>{});
  }
});

client.login(process.env.DISCORD_TOKEN);
