# The Feed

A public, permanent, black-and-gold feed for ideas and vents. No database
server, no paid services — one JSON file holds every post, and it doubles
as a Telegram Mini App.

## Run it locally

```
node server/index.js
```

Then open http://localhost:3000

## Deploy for free (so it's actually public)

1. Push this folder to a GitHub repo.
2. Create a free account on Render.com (or Railway, or Fly.io).
3. New Web Service -> connect your repo.
   - Build command: (leave blank, no dependencies)
   - Start command: `node server/index.js`
4. **Important — persistence**: on Render's free tier, the filesystem resets
   on every redeploy. Add a free persistent disk (Render: Settings -> Disks
   -> mount at `/opt/render/project/src/server`) so `data.json` survives
   forever, not just until your next deploy.
5. Render gives you a live URL like `https://your-app.onrender.com` — that's
   your public site.

## Turn it into a Telegram Mini App

1. Message **@BotFather** on Telegram -> `/newbot` -> follow the prompts ->
   copy your bot token.
2. Message @BotFather -> `/mybots` -> pick your bot -> **Bot Settings** ->
   **Menu Button** -> set it to your deployed URL from step 5 above.
   That alone makes "Open App" launch your site inside Telegram — no extra
   code required.
3. (Optional) Run `bot/bot.js` for a `/start` command with a custom welcome
   message and button:
   ```
   BOT_TOKEN=your_token WEBAPP_URL=https://your-app.onrender.com node bot/bot.js
   ```
   Keep this running (e.g. on the same Render account, or any free always-on
   host) if you want `/start` to work.

## How posts stay "forever"

Every post is written to `server/data.json` immediately on submit — not kept
in memory. As long as that file lives on a persistent disk (see step 4
above), your posts survive restarts, redeploys, and crashes.

## Structure

```
public/        the website (and Mini App) frontend
server/        the API + JSON file storage
bot/           optional Telegram bot for /start
```
