import { auth } from "../auth";

type StaffAccess = { allowed: true; userName: string } | { allowed: false; reason: string };

export async function getStaffAccess(): Promise<StaffAccess> {
  const session = await auth();
  const user = session?.user as (typeof session.user & { id?: string }) | undefined;
  if (!user?.id) return { allowed: false, reason: "Sign in with your Discord account to continue." };

  const guildId = process.env.DISCORD_GUILD_ID;
  const botToken = process.env.DISCORD_BOT_TOKEN;
  if (!guildId || !botToken) {
    return { allowed: false, reason: "Staff access is not configured yet. Ask the site administrator to finish the private Discord connection." };
  }

  const headers = { Authorization: `Bot ${botToken}` };
  const [memberResponse, rolesResponse] = await Promise.all([
    fetch(`https://discord.com/api/v10/guilds/${guildId}/members/${user.id}`, { headers, cache: "no-store" }),
    fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, { headers, cache: "no-store" })
  ]);

  if (memberResponse.status === 404) return { allowed: false, reason: "Your Discord account is not a member of the farming community server." };
  if (!memberResponse.ok || !rolesResponse.ok) {
    return { allowed: false, reason: "Discord staff verification is temporarily unavailable. Please try again later." };
  }

  const member = await memberResponse.json() as { roles?: string[] };
  const roles = await rolesResponse.json() as Array<{ id: string; name: string }>;
  const allowedNames = (process.env.DISCORD_STAFF_ROLE_NAMES || "Farm Manager,Moderator,Administrator")
    .split(",").map(name => name.trim().toLowerCase()).filter(Boolean);
  const memberRoleIds = new Set(member.roles || []);
  const hasStaffRole = roles.some(role => memberRoleIds.has(role.id) && allowedNames.includes(role.name.toLowerCase()));

  if (!hasStaffRole) return { allowed: false, reason: "Your Discord account is verified, but it does not have an approved staff role." };
  return { allowed: true, userName: user.name || "Staff member" };
}
