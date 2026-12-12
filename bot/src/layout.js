const {ChannelType,PermissionFlagsBits}=require('discord.js');

const sections=[
  ['🌾 START HERE',['👋・welcome','📜・rules','📢・announcements','📌・community-info']],
  ['🌱 COMMUNITY FARM',['💬・general-chat','🤝・introductions','📸・farm-showcase','💡・suggestions','🎉・community-events']],
  ['🚜 FARMING SIMULATOR 25',['🌱・fs25-chat','🧑‍🌾・find-a-farm','🗺️・map-discussion','🛠️・mods-and-modhub','🎮・multiplayer-chat','📡・server-info','🌾・crop-talk','🚛・equipment-talk']],
  ['🎟️ COMMUNITY SUPPORT',['🆘・support','🎫・ticket-queue']],
  ['🔒 STAFF WORKSHOP',['🛡️・staff-chat','📋・mod-logs','📝・staff-notes']]
];

const roleNames=['Community Member','Farm Manager','Farm Helper','Moderator','Administrator'];

async function setup(g){
  for(const name of roleNames){
    if(!g.roles.cache.some(r=>r.name===name)){
      await g.roles.create({name,permissions:[],reason:'Brandon’s Farming Community layout setup'});
    }
  }

  const staffRoles=roleNames.filter(n=>['Farm Manager','Farm Helper','Moderator','Administrator'].includes(n))
    .map(n=>g.roles.cache.find(r=>r.name===n)).filter(Boolean);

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

  return 'Brandon’s Farming Community layout setup complete. Missing roles, categories, and channels were added; existing items were retained. Staff workshop and ticket queue are private.';
}

module.exports={setup};
