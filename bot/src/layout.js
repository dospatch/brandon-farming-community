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
  let rolesCreated=0,categoriesCreated=0,channelsCreated=0;
  const roleMap=new Map();
  for(const [name,permissions] of Object.entries(rolePermissions)){
    let role=g.roles.cache.find(r=>r.name===name);
    if(!role){
      role=await g.roles.create({name,permissions,reason:'Add missing Brandon’s Farming Community role'});
      rolesCreated++;
    }
    // Existing role permissions are deliberately preserved.
    roleMap.set(name,role);
  }
  const staffRoles=staffNames.map(name=>roleMap.get(name)).filter(Boolean);
  const botId=g.client.user.id, everyoneId=g.roles.everyone.id;
  for(const [title,names] of sections){
    const privateCategory=title==='🔒 STAFF WORKSHOP';
    let cat=g.channels.cache.find(c=>c.name===title&&c.type===ChannelType.GuildCategory);
    if(!cat){
      const permissionOverwrites=privateCategory
        ? [{id:everyoneId,deny:[PermissionFlagsBits.ViewChannel]},...staffRoles.map(role=>({id:role.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]})),{id:botId,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.ManageChannels]}]
        : undefined;
      cat=await g.channels.create({name:title,type:ChannelType.GuildCategory,permissionOverwrites,reason:'Add missing farming community category'});
      categoriesCreated++;
    }
    // Existing category permissions and channel placement are deliberately preserved.
    for(const name of names){
      let channel=g.channels.cache.find(c=>c.name===name&&c.type===ChannelType.GuildText);
      if(!channel){
        const permissionOverwrites=name==='🎫・ticket-queue'
          ? [{id:everyoneId,deny:[PermissionFlagsBits.ViewChannel]},...staffRoles.map(role=>({id:role.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]})),{id:botId,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.ManageChannels]}]
          : undefined;
        channel=await g.channels.create({name,type:ChannelType.GuildText,parent:cat.id,permissionOverwrites,reason:'Add missing farming community channel'});
        channelsCreated++;
      }
    }
  }
  return 'Safe setup complete. Added '+rolesCreated+' missing roles, '+categoriesCreated+' missing categories, and '+channelsCreated+' missing channels. Existing roles, channel permissions, category permissions, and channel placement were left unchanged. Run /farm-audit to review any existing layout or privacy issues before making repairs.';
}
function auditServer(g){
  const issues=[];
  for(const roleName of Object.keys(rolePermissions))if(!g.roles.cache.some(r=>r.name===roleName))issues.push('Missing role: '+roleName);
  const everyoneId=g.roles.everyone.id;
  for(const [categoryName,names] of sections){
    const category=g.channels.cache.find(c=>c.name===categoryName&&c.type===ChannelType.GuildCategory);
    if(!category){issues.push('Missing category: '+categoryName);for(const n of names)issues.push('Missing channel: '+n+' (category absent)');continue;}
    const isPrivate=categoryName==='🔒 STAFF WORKSHOP';
    const ow=category.permissionOverwrites.cache.get(everyoneId);
    if(isPrivate){
      if(ow?.allow.has(PermissionFlagsBits.ViewChannel)||!ow?.deny.has(PermissionFlagsBits.ViewChannel))issues.push('Staff category is not explicitly hidden from @everyone: '+categoryName);
    }else if(ow?.deny.has(PermissionFlagsBits.ViewChannel)||!ow?.allow.has(PermissionFlagsBits.ViewChannel)){
      issues.push('Public category does not explicitly allow @everyone to view: '+categoryName);
    }
    for(const channelName of names){
      const channel=g.channels.cache.find(c=>c.name===channelName&&c.type===ChannelType.GuildText);
      if(!channel){issues.push('Missing channel: '+channelName);continue;}
      if(channel.parentId!==category.id)issues.push('Misplaced channel: '+channelName+' (expected '+categoryName+')');
      if(channelName!=='🎫・ticket-queue'&&channel.parentId===category.id&&!channel.permissionsLocked)issues.push('Permissions not synchronized: '+channelName);
      if(channelName==='🎫・ticket-queue'){
        const ticketOw=channel.permissionOverwrites.cache.get(everyoneId);
        if(!ticketOw?.deny.has(PermissionFlagsBits.ViewChannel)||ticketOw.allow.has(PermissionFlagsBits.ViewChannel))issues.push('Ticket queue is not explicitly private: '+channelName);
      }
    }
  }
  return {expectedCategories:sections.length,expectedChannels:sections.reduce((n,section)=>n+section[1].length,0),issueCount:issues.length,issues};
}
module.exports={setup,staffNames,auditServer};
