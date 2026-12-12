const {ChannelType,PermissionFlagsBits}=require('discord.js');

const sections=[
  ['🌾 START HERE',['👋・welcome','📜・rules','📢・announcements','📌・community-info']],
  ['🌱 COMMUNITY FARM',['💬・general-chat','🤝・introductions','📸・farm-showcase','💡・suggestions','🎉・community-events']],
  ['🚜 FARMING SIMULATOR 25',['🌱・fs25-chat','🧑‍🌾・find-a-farm','🗺️・map-discussion','🛠️・mods-and-modhub','🎮・multiplayer-chat','📡・server-info','🌾・crop-talk','🚛・equipment-talk']],
  ['🎟️ COMMUNITY SUPPORT',['🆘・support','🎫・ticket-queue']],
  ['🔒 STAFF WORKSHOP',['🛡️・staff-chat','📋・mod-logs','📝・staff-notes']]
];

// Least-privilege staff permissions; the bot itself needs Manage Roles + Manage Channels.
const rolePermissions={
  'Community Member':[],
  'Farm Manager':[PermissionFlagsBits.ManageGuild,PermissionFlagsBits.ManageChannels,PermissionFlagsBits.ManageMessages],
  'Farm Helper':[],
  'Moderator':[PermissionFlagsBits.ManageChannels,PermissionFlagsBits.ManageMessages,PermissionFlagsBits.ModerateMembers],
  'Administrator':[PermissionFlagsBits.Administrator]
};
const staffNames=['Farm Manager','Farm Helper','Moderator','Administrator'];

async function setup(g){
  for(const name of Object.keys(rolePermissions)){
    let role=g.roles.cache.find(r=>r.name===name);
    if(!role)role=await g.roles.create({name,permissions:rolePermissions[name],reason:'Brandon’s Farming Community role permissions'});
    else if(role.permissions.bitfield!==BigInt(rolePermissions[name].reduce((bits,permission)=>bits|permission,0n))){
      await role.setPermissions(rolePermissions[name],'Apply Brandon’s Farming Community role permissions');
    }
  }

  const staffRoles=staffNames.map(n=>g.roles.cache.find(r=>r.name===n)).filter(Boolean);
  for(const [title,names] of sections){
    let cat=g.channels.cache.find(c=>c.name===title&&c.type===ChannelType.GuildCategory);
    if(!cat)cat=await g.channels.create({name:title,type:ChannelType.GuildCategory,reason:'Farm community layout setup'});

    for(const name of names){
      if(g.channels.cache.some(c=>c.name===name&&c.parentId===cat.id))continue;
      const privateStaff=title==='🔒 STAFF WORKSHOP'||name==='🎫・ticket-queue';
      const overwrites=privateStaff?[
        {id:g.roles.everyone.id,deny:[PermissionFlagsBits.ViewChannel]},
        ...staffRoles.map(role=>({id:role.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]}))
      ]:[];
      await g.channels.create({name,type:ChannelType.GuildText,parent:cat.id,permissionOverwrites:overwrites,reason:'Farm community layout setup'});
    }
  }
  return 'Community layout setup complete. Added missing items and applied scoped role permissions. Staff Workshop and ticket queue are private; existing items were retained.';
}
module.exports={setup,staffNames};
