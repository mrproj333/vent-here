const API = ''; // same-origin; leave blank when frontend & backend are served together

const form = document.getElementById('postForm');
const bodyInput = document.getElementById('bodyInput');
const charCount = document.getElementById('charCount');
const feed = document.getElementById('feed');
const emptyState = document.getElementById('emptyState');
const typeBtns = document.querySelectorAll('.type-btn');

let currentType = 'idea';
const likedPosts = new Set(JSON.parse(localStorage.getItem('likedPosts') || '[]'));

typeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    typeBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentType = btn.dataset.type;
  });
});

bodyInput.addEventListener('input', () => {
  charCount.textContent = bodyInput.value.length;
});

function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + 'm ago';
  if (s < 86400) return Math.floor(s / 3600) + 'h ago';
  if (s < 2592000) return Math.floor(s / 86400) + 'd ago';
  return new Date(ts).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

function renderPost(post, index) {
  const el = document.createElement('article');
  el.className = 'post';
  el.style.animationDelay = `${Math.min(index * 0.05, 0.5)}s`;
  const liked = likedPosts.has(post.id);
  el.innerHTML = `
    <div class="post-meta">
      <span class="post-tag ${post.type}">${post.type}</span>
      <span class="post-date">${timeAgo(post.created_at)}</span>
    </div>
    <p class="post-body">${escapeHtml(post.body)}</p>
    <button class="like-btn ${liked ? 'liked' : ''}" data-id="${post.id}">
      <span class="like-icon">${liked ? '\u2605' : '\u2606'}</span>
      <span class="like-count">${post.likes}</span>
    </button>
  `;
  el.querySelector('.like-btn').addEventListener('click', (e) => handleLike(post.id, e.currentTarget));
  return el;
}

async function handleLike(id, btn) {
  if (likedPosts.has(id)) return;
  try {
    const res = await fetch(`${API}/api/posts/${id}/like`, { method: 'POST' });
    const updated = await res.json();
    likedPosts.add(id);
    localStorage.setItem('likedPosts', JSON.stringify([...likedPosts]));
    btn.classList.add('liked');
    btn.querySelector('.like-icon').textContent = '\u2605';
    btn.querySelector('.like-count').textContent = updated.likes;
  } catch (e) {
    console.error('Like failed', e);
  }
}

async function loadFeed() {
  try {
    const res = await fetch(`${API}/api/posts`);
    const posts = await res.json();
    feed.innerHTML = '';
    emptyState.style.display = posts.length ? 'none' : 'block';
    posts.forEach((post, i) => feed.appendChild(renderPost(post, i)));
  } catch (e) {
    console.error('Failed to load feed', e);
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = bodyInput.value.trim();
  if (!body) return;
  const submitBtn = form.querySelector('.post-btn');
  submitBtn.disabled = true;
  try {
    const res = await fetch(`${API}/api/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body, type: currentType })
    });
    if (!res.ok) {
      const err = await res.json();
      alert(err.error || 'Something went wrong.');
      return;
    }
    bodyInput.value = '';
    charCount.textContent = '0';
    await loadFeed();
  } catch (e) {
    alert('Could not post. Check your connection.');
  } finally {
    submitBtn.disabled = false;
  }
});

// Telegram Mini App integration — no-op harmlessly outside Telegram
if (window.Telegram && window.Telegram.WebApp) {
  window.Telegram.WebApp.ready();
  window.Telegram.WebApp.expand();
}

loadFeed();
