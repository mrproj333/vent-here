// Minimal Telegram bot — just gives users a button that opens your hosted
// site as a Mini App. No extra libraries needed: raw fetch to the Bot API.
//
// Setup:
// 1. Message @BotFather on Telegram -> /newbot -> get your BOT_TOKEN
// 2. Message @BotFather -> /newapp (or /mybots -> your bot -> Bot Settings ->
//    Menu Button / Mini App) -> set the Web App URL to your deployed site
//    (e.g. https://your-app.onrender.com)
// 3. Set BOT_TOKEN below (as an env var, never commit it) and WEBAPP_URL to
//    your live site.
// 4. Run: node bot/bot.js

const BOT_TOKEN = process.env.BOT_TOKEN || 'PUT_YOUR_TOKEN_HERE';
const WEBAPP_URL = process.env.WEBAPP_URL || 'https://your-app-url.com';
const API = `https://api.telegram.org/bot${BOT_TOKEN}`;

let offset = 0;

async function getUpdates() {
  const res = await fetch(`${API}/getUpdates?offset=${offset}&timeout=30`);
  const data = await res.json();
  return data.result || [];
}

async function sendMessage(chatId, text, replyMarkup) {
  await fetch(`${API}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      reply_markup: replyMarkup
    })
  });
}

async function loop() {
  while (true) {
    try {
      const updates = await getUpdates();
      for (const update of updates) {
        offset = update.update_id + 1;
        const msg = update.message;
        if (!msg || !msg.text) continue;

        if (msg.text === '/start') {
          await sendMessage(msg.chat.id, 'Ideas that stick. Thoughts that needed out.\n\nTap below to open the feed.', {
            inline_keyboard: [[
              { text: 'Open the feed', web_app: { url: WEBAPP_URL } }
            ]]
          });
        }
      }
    } catch (e) {
      console.error('Bot loop error:', e.message);
      await new Promise(r => setTimeout(r, 3000));
    }
  }
}

if (BOT_TOKEN === 'PUT_YOUR_TOKEN_HERE') {
  console.log('Set BOT_TOKEN and WEBAPP_URL env vars before running.');
} else {
  console.log('Bot running...');
  loop();
}
