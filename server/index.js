const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const DATA_FILE = path.join(__dirname, 'data.json');

// Persistent data file — this is what makes posts "last forever".
// As long as this file isn't deleted, your data survives restarts/redeploys.
// IMPORTANT: on Render/Fly/Railway free tiers, attach a persistent disk/volume
// mounted at this directory, or the file resets on every redeploy.
function loadPosts() {
  if (!fs.existsSync(DATA_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (e) {
    return [];
  }
}
function savePosts(posts) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(posts, null, 2));
}

let posts = loadPosts();
let nextId = posts.reduce((max, p) => Math.max(max, p.id), 0) + 1;

// Very basic per-IP rate limiting so a public form can't be spammed.
const lastPostAt = new Map();

const MIME = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml'
};

function send(res, status, data, headers = {}) {
  res.writeHead(status, { 'Access-Control-Allow-Origin': '*', ...headers });
  res.end(data);
}

function sendJson(res, status, obj) {
  send(res, status, JSON.stringify(obj), { 'Content-Type': 'application/json' });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > 20_000) { reject(new Error('Payload too large')); req.destroy(); return; }
      data += chunk;
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function serveStatic(req, res, urlPath) {
  let filePath = urlPath === '/' ? '/index.html' : urlPath;
  filePath = path.join(PUBLIC_DIR, filePath);
  if (!filePath.startsWith(PUBLIC_DIR)) return send(res, 403, 'Forbidden');
  fs.readFile(filePath, (err, content) => {
    if (err) return send(res, 404, 'Not found');
    const ext = path.extname(filePath);
    send(res, 200, content, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const { pathname } = url;

  if (req.method === 'OPTIONS') {
    return send(res, 204, '', { 'Access-Control-Allow-Methods': 'GET,POST', 'Access-Control-Allow-Headers': 'Content-Type' });
  }

  // GET /api/posts
  if (req.method === 'GET' && pathname === '/api/posts') {
    const sorted = [...posts].sort((a, b) => b.created_at - a.created_at);
    return sendJson(res, 200, sorted);
  }

  // POST /api/posts
  if (req.method === 'POST' && pathname === '/api/posts') {
    const ip = req.socket.remoteAddress;
    const now = Date.now();
    if (now - (lastPostAt.get(ip) || 0) < 10_000) {
      return sendJson(res, 429, { error: 'Slow down a bit before posting again.' });
    }
    try {
      const raw = await readBody(req);
      const { body, type } = JSON.parse(raw || '{}');
      if (!body || typeof body !== 'string' || !body.trim()) {
        return sendJson(res, 400, { error: 'Post body is required.' });
      }
      if (body.length > 2000) {
        return sendJson(res, 400, { error: 'Keep it under 2000 characters.' });
      }
      if (type !== 'idea' && type !== 'vent') {
        return sendJson(res, 400, { error: 'Type must be idea or vent.' });
      }
      const post = { id: nextId++, body: body.trim(), type, likes: 0, created_at: now };
      posts.push(post);
      savePosts(posts);
      lastPostAt.set(ip, now);
      return sendJson(res, 201, post);
    } catch (e) {
      return sendJson(res, 400, { error: 'Invalid request.' });
    }
  }

  // POST /api/posts/:id/like
  const likeMatch = pathname.match(/^\/api\/posts\/(\d+)\/like$/);
  if (req.method === 'POST' && likeMatch) {
    const id = Number(likeMatch[1]);
    const post = posts.find(p => p.id === id);
    if (!post) return sendJson(res, 404, { error: 'Not found.' });
    post.likes += 1;
    savePosts(posts);
    return sendJson(res, 200, post);
  }

  if (req.method === 'GET') return serveStatic(req, res, pathname);

  send(res, 404, 'Not found');
});

server.listen(PORT, () => console.log(`Listening on port ${PORT}`));
