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
    if(!cat)cat=await g.channels.create({name:title,type:ChannelType.GuildCategory,reason:'Farm community layout setup'});

    // Apply category-level access so newly created and synchronized channels inherit the intended visibility.
    const categoryOverwrites=privateCategory
      ? [
          {id:everyoneId,deny:[PermissionFlagsBits.ViewChannel]},
          ...staffRoles.map(role=>({id:role.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]})),
          {id:botId,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.ManageChannels]}
        ]
      : [
          {id:everyoneId,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]},
          {id:botId,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.ManageChannels]}
        ];
    await cat.permissionOverwrites.set(categoryOverwrites,{reason:'Repair farming community category permissions'});

    for(const name of names){
      // Reuse and move an existing matching channel instead of creating a duplicate when it is misplaced.
      let channel=g.channels.cache.find(c=>c.name===name&&c.type===ChannelType.GuildText);
      if(!channel)channel=await g.channels.create({name,type:ChannelType.GuildText,parent:cat.id,reason:'Farm community layout setup'});
      else if(channel.parentId!==cat.id)await channel.setParent(cat.id,{lockPermissions:true,reason:'Move existing channel into the farming community layout'});
      else await channel.lockPermissions();

      // The ticket queue is private even though its parent support category is public.
      if(name==='🎫・ticket-queue'){
        const ticketOverwrites=[
          {id:everyoneId,deny:[PermissionFlagsBits.ViewChannel]},
          ...staffRoles.map(role=>({id:role.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]})),
          {id:botId,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.ManageChannels]}
        ];
        await channel.permissionOverwrites.set(ticketOverwrites,{reason:'Keep the ticket queue private to staff and the bot'});
      }
    }
  }
  return 'Farm server setup/repair finished: roles were checked, existing channels were organized into the correct categories, missing channels were added, category permissions were synchronized, public areas were made visible, and staff/ticket queue access was kept private. Existing channels were reused to avoid duplicates.';
}
module.exports={setup,staffNames};
