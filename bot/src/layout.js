const {ChannelType,PermissionFlagsBits}=require('discord.js');

const sections=[
  ['🌾 START HERE',['👋・welcome','📜・rules','📢・announcements','📌・community-info','👤・about-me']],
  ['🌱 COMMUNITY FARM',['💬・general-chat','🤝・introductions','📸・farm-showcase','💡・suggestions','🎉・community-events']],
  ['🚜 FARMING SIMULATOR 25',['🌱・fs25-chat','🧑‍🌾・find-a-farm','🗺️・map-discussion','🛠️・mods-and-modhub','🎮・multiplayer-chat','📡・server-info','🌾・crop-talk','🚛・equipment-talk']],
  ['🎟️ COMMUNITY SUPPORT',['🆘・support','🎫・ticket-queue']],
  ['🔒 STAFF WORKSHOP',['🛡️・staff-chat','📋・mod-logs','📝・staff-notes']]
];

const rolePermissions={
  'Community Member':[],
  'Farm Manager':[PermissionFlagsBits.ManageGuild,PermissionFlagsBits.ManageChannels,PermissionFlagsBits.ManageMessages],
  'Farm Helper':[],
  'Moderator':[PermissionFlagsBits.ManageChannels,PermissionFlagsBits.ManageMessages,PermissionFlagsBits.ModerateMembers],
  'Administrator':[PermissionFlagsBits.Administrator]
};
const staffNames=['Farm Manager','Farm Helper','Moderator','Administrator'];

async function setup(g){
  const roleMap=new Map();
  for(const [name,permissions] of Object.entries(rolePermissions)){
    let role=g.roles.cache.find(r=>r.name===name);
    if(!role)role=await g.roles.create({name,permissions,reason:'Brandon’s Farming Community role setup'});
    else if(role.permissions.bitfield!==BigInt(permissions.reduce((bits,permission)=>bits|permission,0n))){
      await role.setPermissions(permissions,'Apply Brandon’s Farming Community role permissions');
    }
    roleMap.set(name,role);
  }

  const staffRoles=staffNames.map(name=>roleMap.get(name)).filter(Boolean);
  const botId=g.client.user.id;
  const everyoneId=g.roles.everyone.id;

  for(const [title,names] of sections){
    const privateCategory=title==='🔒 STAFF WORKSHOP';
    let cat=g.channels.cache.find(c=>c.name===title&&c.type===ChannelType.GuildCategory);
    if(!cat)cat=await g.channels.create({name:title,type:ChannelType.GuildCategory,reason:'Farm community layout setup'};

    const categoryOverwrites=privateCategory
      ? [{id:everyoneId,deny:[PermissionFlagsBits.ViewChannel]},...staffRoles.map(role=>({id:role.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]})),{id:botId,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.ManageChannels]}]
      : [{id:everyoneId,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]},{id:botId,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.ManageChannels]}];
    await cat.permissionOverwrites.set(categoryOverwrites,{reason:'Repair farming community category permissions'});

    for(const name of names){
      let channel=g.channels.cache.find(c=>c.name===name&&c.type===ChannelType.GuildText);
      if(!channel)channel=await g.channels.create({name,type:ChannelType.GuildText,parent:cat.id,reason:'Farm community layout setup'});
      else if(channel.parentId!==cat.id)await channel.setParent(cat.id,{lockPermissions:true,reason:'Move existing channel into the farming community layout'});
      else await channel.lockPermissions();

      if(name==='🎫・ticket-queue'){
        await channel.permissionOverwrites.set([{id:everyoneId,deny:[PermissionFlagsBits.ViewChannel]},...staffRoles.map(role=>({id:role.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]})),{id:botId,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.ManageChannels]}],{reason:'Keep the ticket queue private to staff and the bot'});
      }
    }
  }
  return 'Farm server setup/repair finished: roles were checked, existing channels were organized into the correct categories, missing channels were added, category permissions were synchronized, public areas were made visible, and staff/ticket queue access was kept private. Existing channels were reused to avoid duplicates.';
}

function auditServer(g){
  const issues=[];
  const requiredRoles=Object.keys(rolePermissions);
  for(const roleName of requiredRoles)if(!g.roles.cache.some(r=>r.name===roleName))issues.push('Missing role: '+roleName);

  const everyoneId=g.roles.everyone.id;
  for(const [categoryName,names] of sections){
    const category=g.channels.cache.find(c=>c.name===categoryName&&c.type===ChannelType.GuildCategory);
    if(!category){issues.push('Missing category: '+categoryName);for(const n of names)issues.push('Missing channel: '+n+' (category absent)');continue;}
    const isPrivate=categoryName==='🔒 STAFF WORKSHOP';
    const everyoneOverwrite=category.permissionOverwrites.cache.get(everyoneId);
    if(isPrivate){
      if(everyoneOverwrite?.allow.has(PermissionFlagsBits.ViewChannel)||!everyoneOverwrite?.deny.has(PermissionFlagsBits.ViewChannel))issues.push('Staff category is not explicitly hidden from @everyone: '+categoryName);
    }else if(everyoneOverwrite?.deny.has(PermissionFlagsBits.ViewChannel)||!everyoneOverwrite?.allow.has(PermissionFlagsBits.ViewChannel)){
      issues.push('Public category does not explicitly allow @everyone to view: '+categoryName);
    }

    for(const channelName of names){
      const channel=g.channels.cache.find(c=>c.name===channelName&&c.type===ChannelType.GuildText);
      if(!channel){issues.push('Missing channel: '+channelName);continue;}
      if(channel.parentId!==category.id)issues.push('Misplaced channel: '+channelName+' (expected '+categoryName+')');
      if(channel.parentId===category.id&&!channel.permissionsLocked)issues.push('Permissions not synchronized: '+channelName);
      if(channelName==='🎫・ticket-queue'){
        const ow=channel.permissionOverwrites.cache.get(everyoneId);
        if(!ow?.deny.has(PermissionFlagsBits.ViewChannel)||ow.allow.has(PermissionFlagsBits.ViewChannel))issues.push('Ticket queue is not explicitly private: '+channelName);
      }
    }
  }
  return {expectedCategories:sections.length,expectedChannels:sections.reduce((n,section)=>n+section[1].length,0),issueCount:issues.length,issues};
}
module.exports={setup,staffNames,auditServer};
