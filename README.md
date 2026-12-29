# Brandon's Farming Community — bot + website

**Real Farming. Big Dreams. One Farm at a Time.**  
Discord: https://discord.gg/N4Q6WVCyhQ  
Application ID: 1581419408897736747

## Project
- Discord bot: `bot/`
- Next.js website: `website/`
- Render bot hosting, Vercel website hosting

## Bot setup
1. Add Render environment variables from `.env.example`.
2. Build: `npm install`; Start: `npm start`.
3. Register slash commands with `npm run register`.
4. Invite using OAuth scopes `bot` and `applications.commands`, permissions Manage Channels, Manage Roles, Send Messages, Embed Links, Read Message History, Add Reactions, View Channels.
5. Run `/setup-farm` as server Administrator only when you intentionally want to create/repair the layout. It reuses existing objects and only adds missing ones.

## Website
Deploy the `website` directory to Vercel, Root Directory set to `website`.

## Commands
/setup-farm, /farm-audit, /farm-help, /farm-info, /farm-welcome, /farm-rules, /suggest, /farm-announce, /farm-poll, /ticket, /ticket-close, /farm-server, /farm-apply, /farm-mod, /farm-status.

## Discord About description
The official updated About Me / About Server copy is maintained in [docs/discord/ABOUT.md](docs/discord/ABOUT.md). It announces that the Farming Simulator 25 multiplayer server is online and is ready to copy into the Discord profile/server description. Keep this document as the source of truth for future edits.

## FS25 live Discord integration

The bot can read the GIANTS Farming Simulator dedicated-server XML stats feed and update a live status message in the existing `📡・server-info` channel (or `SERVER_STATUS_CHANNEL_ID` when configured). It reports feed availability, server name, map, game version, current players/slots, and the active mod list. It checks once per minute by default and posts a brief notice when the feed changes between responding and unreachable.

### Connect the GPORTAL server
1. Open the GPORTAL server panel and launch **Farming Simulator Webinterface**.
2. In the GIANTS web interface, open **Settings → Miscellaneous**.
3. Under **Web API (RESTful)**, activate the Web API and copy the **Link XML** address.
4. Use the externally reachable HTTPS form of that Link XML address. If the generated address contains a private/internal host and port, follow the hosting provider's external-address instructions; do not guess a port or expose the private host.
5. In Render, open the `brandon-farm-assistant` service's Environment page and add:
   - `FS25_STATS_URL` = the complete HTTPS Link XML URL, including its `code=` query parameter.
   - `FS25_SERVER_IP` = the public game-server IP (currently `176.57.143.89`).
   - `FS25_POLL_INTERVAL_MS` = `60000` (optional; minimum 30000).
   - `SERVER_STATUS_CHANNEL_ID` = the ID of the existing server-info channel (optional; otherwise the bot finds `📡・server-info`).
6. Save the environment variables and deploy/restart the Render service. The bot will create or update one status message in the existing channel; it will not create a new Discord channel.

**Security:** The Link XML URL contains a read-only access code. Store it only in Render environment variables. Do not commit it to GitHub, paste it into Discord, or include it in screenshots. If it is exposed, deactivate and regenerate the Web API code in the GIANTS interface, then update Render.

### Farmer applications and access control
Members run `/farm-apply` and answer platform, FS25 experience, availability, preferred play style, and rules agreement. The bot creates a private application channel under the existing Community Support category, visible to the applicant and staff. Farm Managers, Moderators, or Administrators can approve or decline using the buttons. Approval assigns the `Approved Farmer` role; no role is granted automatically on application.

When the first application is submitted, the bot restricts the existing `📡・server-info` channel to the `Approved Farmer` role and staff. Approved farmers can read server details; applicants and other members cannot. The bot reuses the existing channel and does not create a duplicate. The bot needs Manage Channels, Manage Roles, Send Messages, Embed Links, Read Message History, and View Channels permissions. Its highest role must be above the `Approved Farmer` role so it can assign it.

**Game access note:** Discord role approval does not automatically change GPORTAL's in-game join password or whitelist. Keep the FS25 join password enabled and share it only in the restricted server-info channel with approved farmers. The GIANTS Web API is read-only: it can report status, connected players, map, vehicles, and mods, but cannot start/stop the server, kick players, change server settings, or approve access inside the game.

## Cloudflare API
A separate Cloudflare Worker is deployed as the public API foundation:
- Worker: `brandon-farming-community-api`
- Public base URL: `https://brandon-farming-community-api.bjcoleman652.workers.dev`
- Source: `cloudflare/worker.js`
- Config: `cloudflare/wrangler.toml`
- `GET /health` — API health response
- `GET /api/community` — public community information

The Discord bot remains a separate persistent `discord.js` Gateway process hosted on Render. The Worker does not replace the bot or store Discord credentials.

## Current completion notes
- The bot registers its guild slash commands automatically after connecting to Discord.
- Support tickets prevent a member from opening multiple active tickets and archive up to 1,000 messages as a text transcript in the configured staff log channel before the ticket is deleted.
- Set `LOG_CHANNEL_ID` to the private staff log channel (recommended: `📋・mod-logs`) and grant the bot View Channel, Send Messages, and Attach Files there.
- The `.env.example` application ID matches the Brandon Farm Assistant Discord application. Keep the actual bot token and server ID in Render secrets; never commit them.

## Hosting notes
- The Discord bot uses a persistent Discord Gateway connection. Render's free web-service tier is not suitable for reliable always-on Gateway hosting; keep the existing Render service running until another host has been tested.
- For an FS25 dedicated server at no additional hosting fee, the practical option is self-hosting on a spare Windows/Linux PC that meets GIANTS' requirements, with stable internet, port forwarding, backups, and the game/server files. This is not a free cloud game server.
- Public FS25 communities such as FarmMP offer free play on their own servers; they do not provide a free private server for this project.

## Website staff dashboard login

The `/staff` dashboard is protected by Discord OAuth and a server-side guild-role check. A Discord account must be a member of the configured community server and hold one of the approved roles (default: Farm Manager, Moderator, or Administrator). Role names are checked against Discord's current guild role list; no applicant data is exposed to the browser before authorization.

Configure these values in **Vercel → Project → Settings → Environment Variables** (Production and Preview as needed):
- `AUTH_SECRET`: a long random secret generated privately (for example, with `openssl rand -base64 32`).
- `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET`: OAuth credentials from the Discord Developer Portal for the community bot application.
- `DISCORD_GUILD_ID`: the Discord server ID.
- `DISCORD_BOT_TOKEN`: the bot token, server-side only. Never put it in a `NEXT_PUBLIC_` variable or commit it.
- `DISCORD_STAFF_ROLE_NAMES`: optional comma-separated role names; defaults to `Farm Manager,Moderator,Administrator`.

In the Discord Developer Portal, add this OAuth redirect URI for the website's stable domain:
`https://YOUR-WEBSITE-DOMAIN/api/auth/callback/discord`

Keep the bot in the configured guild. The website uses its bot token only on the server to verify guild membership and staff role assignments. The Discord OAuth client secret, bot token, and auth secret must remain private. Until the Vercel variables and OAuth redirect URI are configured, the staff page remains locked; a successful build does not mean sign-in is operational.

The website's existing `GUILD_ID` and `DISCORD_TOKEN` values in the root environment example are for the Render bot. The website uses the separate names above so credentials can be managed independently.
