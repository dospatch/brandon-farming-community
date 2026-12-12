# Brandon's Farming Community — bot + website

**Real Farming. Big Dreams. One Farm at a Time.**  
Discord: https://discord.gg/pGByTceqx5  
Application ID: 1581400463805522042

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
