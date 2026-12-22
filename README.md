# Brandon's Farming Community — bot + website

**Real Farming. Big Dreams. One Farm at a Time.**  
Discord: https://discord.gg/N4Q6WVCyhQ  
Discord application ID: `1581419408897736747`

## Project
- Discord bot: `bot/`
- Next.js website: `website/`
- Render bot hosting, Vercel website hosting
- Cloudflare Worker API foundation: `cloudflare/`

## Bot setup
1. Add the environment variables from `.env.example` to the Render service.
2. Build: `npm install`; Start: `npm start`.
3. The bot registers its guild slash commands automatically after connecting to Discord. The optional manual command is `npm run register`.
4. Invite using OAuth scopes `bot` and `applications.commands`. Required bot permissions include View Channels, Send Messages, Embed Links, Read Message History, Add Reactions, Manage Channels, and Manage Roles for setup.
5. Run `/farm-audit` first as a server Administrator to inspect the existing server.
6. Run `/setup-farm` only after reviewing the audit. Setup adds missing roles, categories, and channels, reuses existing objects, and deliberately leaves existing role permissions, channel permissions, and channel placement unchanged.

## Commands
- `/farm-help` — show commands
- `/farm-audit` — read-only server layout and privacy audit (Administrator)
- `/setup-farm` — add missing layout objects without overwriting existing permissions (Administrator)
- `/farm-info` — publish community information
- `/farm-welcome`, `/farm-rules` — publish welcome and rules posts (Manage Server)
- `/farm-announce` — publish an announcement (Manage Server)
- `/farm-poll` — create a two-choice poll
- `/suggest` — submit a community suggestion
- `/ticket`, `/ticket-close` — private support ticket and transcript archiving
- `/farm-server` — publish FS25 multiplayer server details (Manage Server)
- `/farm-mod` — share an FS25 mod webpage
- `/farm-status` — report bot and Discord server status

## Ticket handling
- Members can have one open ticket at a time.
- Tickets are private to the opener, configured staff roles, and the bot.
- `/ticket-close` saves a text transcript (up to the most recent 100 messages) in `📋・mod-logs` or the configured `LOG_CHANNEL_ID` before deleting the ticket.
- Keep the mod-logs channel private to staff. The bot needs permission to view and send messages there.

## Hosting and live FS25 integration
The Discord bot is a persistent Discord Gateway process hosted separately from the game server. Render free web services spin down when idle and are not suitable for a reliable always-on Gateway bot; a continuously running Render worker requires paid compute.

The Cloudflare Worker is a public API foundation, not a game server and not a Discord Gateway host. It currently reports API health and public community information only.

Live FS25 server telemetry, player counts, start/stop controls, mod synchronization, and game-server administration require an actual dedicated-server host, supported server access, and credentials. Do not publish RCON passwords, server passwords, Discord tokens, or API secrets in GitHub or public channels.

## Cloudflare API
Worker: `brandon-farming-community-api`  
Base URL: `https://brandon-farming-community-api.bjcoleman652.workers.dev`

- `GET /health` — API health response
- `GET /api/community` — public community information

The Worker does not replace the Render Discord bot, store Discord credentials, or claim live FS25 server status.
