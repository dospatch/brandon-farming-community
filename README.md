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
5. Run `/setup-farm` as server Administrator. The setup preserves existing objects and only adds missing ones.

## Website
Deploy the `website` directory to Vercel, Root Directory set to `website`.

## Commands
/setup-farm, /farm-help, /farm-info, /suggest, /farm-announce, /farm-poll, /ticket, /ticket-close, /farm-server, /farm-mod, /farm-status.

## FS25 live integration
Game server telemetry/admin, mod synchronization, DB persistence, transcript storage, website API, and advanced monitoring require actual dedicated-server API access and credentials. Keep bot tokens/passwords secret; free-tier hosting can sleep or have limitations.

## Cloudflare API
A separate Cloudflare Worker is deployed as the public API foundation:
- Worker: `brandon-farming-community-api`
- Public base URL: `https://brandon-farming-community-api.bjcoleman652.workers.dev`
- Source: `cloudflare/worker.js`
- Config: `cloudflare/wrangler.toml`
- `GET /health` — API health response
- `GET /api/community` — public community information

The Discord bot remains a separate persistent `discord.js` Gateway process hosted on Render. The Worker does not replace the bot, store Discord credentials, or claim live bot status. A later authenticated status bridge can connect the Render bot to this API without moving the Gateway connection to Workers.


## Current completion notes
- The bot registers its guild slash commands automatically after connecting to Discord.
- Support tickets now prevent a member from opening multiple active tickets and archive up to 1,000 messages as a text transcript in the configured staff log channel before the ticket is deleted.
- Set `LOG_CHANNEL_ID` to the private staff log channel (recommended: `📋・mod-logs`) and grant the bot View Channel, Send Messages, and Attach Files there.
- The `.env.example` application ID matches the Brandon Farm Assistant Discord application. Keep the actual bot token and server ID in Render secrets; never commit them.

## Hosting notes
- The Discord bot uses a persistent Discord Gateway connection. Render's free web-service tier is not suitable for reliable always-on Gateway hosting; keep the existing Render service running until another host has been tested.
- Quaxly and Wispbyte currently advertise free Discord bot hosting, but verify current limits, terms, and GitHub deployment support before migrating.
- For an FS25 dedicated server at no additional hosting fee, the practical option is self-hosting on a spare Windows/Linux PC that meets GIANTS' requirements, with stable internet, port forwarding, backups, and the game/server files. This is not a free cloud game server.
- Public FS25 communities such as FarmMP offer free play on their own servers; they do not provide a private server for this project.
- Live in-game player counts, server controls, mod sync, and game telemetry remain unimplemented until the dedicated server and its supported access method are available.
