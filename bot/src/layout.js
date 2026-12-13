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

  for(const [title,names] of sections){
    let cat=g.channels.cache.find(c=>c.name===title&&c.type===ChannelType.GuildCategory);
    if(!cat)cat=await g.channels.create({name:title,type:ChannelType.GuildCategory,reason:'Farm community layout setup'});

    for(const name of names){
      let channel=g.channels.cache.find(c=>c.name===name&&c.parentId===cat.id&&c.type===ChannelType.GuildText);
      if(!channel)channel=await g.channels.create({name,type:ChannelType.GuildText,parent:cat.id,reason:'Farm community layout setup'});

      const privateStaff=title==='🔒 STAFF WORKSHOP'||name==='🎫・ticket-queue';
      if(privateStaff){
        // Patch only the permissions needed for privacy, preserving unrelated custom overwrites.
        await channel.permissionOverwrites.edit(g.roles.everyone.id,{ViewChannel:false},{reason:'Keep staff and ticket queue channels private'});
        for(const role of staffRoles){
          await channel.permissionOverwrites.edit(role.id,{ViewChannel:true,SendMessages:true,ReadMessageHistory:true},{reason:'Grant scoped staff access'});
        }
        await channel.permissionOverwrites.edit(botId,{ViewChannel:true,SendMessages:true,ReadMessageHistory:true,ManageChannels:true},{reason:'Allow Farm Assistant to manage support and staff channels'});
      }
    }
  }
  return 'Community layout setup complete. Missing items were added, scoped permissions were repaired, staff and ticket queue remain private, and existing channels were retained.';
}
module.exports={setup,staffNames};
