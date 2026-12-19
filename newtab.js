const $ = s => document.querySelector(s);
const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const safeUrl = u => { try { const x = new URL(u); return (x.protocol === 'https:' || x.protocol === 'http:') ? x.href : null; } catch (e) { return null; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

// ---------- Clock ----------
function tick() {
  const n = new Date();
  $('#clock').textContent = n.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  $('#date').textContent = n.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
}
tick(); setInterval(tick, 1000);

// ---------- Tasks ----------
let tasks = load('tasks', []);
tasks = (Array.isArray(tasks) ? tasks : []).filter(t => t && typeof t.text === 'string').slice(0, 200).map(t => ({ text: t.text.slice(0, 200), done: !!t.done }));
function renderTasks() {
  const list = $('#list'); list.innerHTML = '';
  tasks.forEach((t, i) => {
    const li = document.createElement('li'); li.className = t.done ? 'done' : '';
    const span = document.createElement('span'); span.textContent = (t.done ? '✅ ' : '⬜ ') + t.text;
    const del = document.createElement('button'); del.textContent = '✕';
    li.onclick = () => { t.done = !t.done; save('tasks', tasks); renderTasks(); };
    del.onclick = e => { e.stopPropagation(); tasks.splice(i, 1); save('tasks', tasks); renderTasks(); };
    li.append(span, del); list.appendChild(li);
  });
}
$('#new').addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.value.trim()) {
    tasks.push({ text: e.target.value.trim(), done: false });
    e.target.value = ''; save('tasks', tasks); renderTasks();
  }
});
renderTasks();

// ---------- Weather ----------
const codes = { 0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Cloudy', 45: 'Fog', 51: 'Drizzle', 61: 'Rain', 71: 'Snow', 80: 'Showers', 95: 'Thunderstorm' };
function weather(lat, lon) {
  lat = Number(lat).toFixed(2); lon = Number(lon).toFixed(2);
  fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code`, { credentials: 'omit', referrerPolicy: 'no-referrer' })
    .then(r => r.json()).then(d => {
      $('#w-temp').textContent = Math.round(d.current.temperature_2m) + '°C';
      const c = d.current.weather_code;
      $('#w-desc').textContent = codes[c] || codes[Object.keys(codes).filter(k => k <= c).pop()] || 'Weather';
    }).catch(() => { $('#w-desc').textContent = 'Weather unavailable'; });
}
navigator.geolocation.getCurrentPosition(p => weather(p.coords.latitude, p.coords.longitude), () => weather(23.02, 72.57));

// ---------- Dock (real app icons) ----------
const defaultApps = ['https://www.youtube.com', 'https://github.com', 'https://claude.ai', 'https://open.spotify.com', 'https://mail.google.com', 'https://www.netflix.com', 'https://drive.google.com', 'https://classroom.google.com'];
let apps = load('apps2', defaultApps);
apps = (Array.isArray(apps) ? apps : defaultApps).map(safeUrl).filter(Boolean).slice(0, 30);
function renderDock() {
  const dock = $('#dock'); dock.innerHTML = '';
  apps.forEach((url, i) => {
    const a = document.createElement('a'); a.href = url; a.rel = 'noopener noreferrer';
    const img = document.createElement('img');
    img.referrerPolicy = 'no-referrer'; img.alt = ''; img.src = 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(new URL(url).hostname) + '&sz=128';
    const x = document.createElement('span'); x.className = 'x'; x.textContent = '✕';
    x.onclick = e => { e.preventDefault(); e.stopPropagation(); apps.splice(i, 1); save('apps2', apps); renderDock(); };
    a.append(img, x);
    a.onclick = e => { if (document.body.classList.contains('edit')) e.preventDefault(); };
    dock.appendChild(a);
  });
  const add = document.createElement('button'); add.className = 'add'; add.textContent = '+'; add.title = 'Add app';
  add.onclick = () => {
    let u = prompt('Website address (e.g. instagram.com):');
    if (!u) return;
    if (!/^https?:\/\//.test(u)) u = 'https://' + u;
    u = safeUrl(u); if (!u) return;
    apps.push(u); save('apps2', apps); renderDock();
  };
  dock.appendChild(add);
}
renderDock();

// ---------- Movable widgets ----------
let pos = load('pos', {});
function place(el, l, t) {
  l = Math.max(0, Math.min(innerWidth - 60, l)); t = Math.max(0, Math.min(innerHeight - 40, t));
  Object.assign(el.style, { left: l + 'px', top: t + 'px', right: 'auto', bottom: 'auto', transform: 'none' });
}
document.querySelectorAll('.w').forEach(el => {
  const p = pos[el.dataset.id]; if (p && isFinite(p.l) && isFinite(p.t)) place(el, +p.l, +p.t);
  el.addEventListener('pointerdown', e => {
    if (!document.body.classList.contains('edit') || e.target.closest('input')) return;
    const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    place(el, r.left, r.top); el.setPointerCapture(e.pointerId);
    const move = ev => place(el, ev.clientX - dx, ev.clientY - dy);
    const up = () => {
      el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up);
      const b = el.getBoundingClientRect(); pos[el.dataset.id] = { l: b.left, t: b.top }; save('pos', pos);
    };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up);
  });
});

// ---------- Settings panel ----------
$('#gear').onclick = () => { $('#panel').hidden = !$('#panel').hidden; };
$('#b-edit').onclick = () => {
  const on = document.body.classList.toggle('edit');
  $('#b-edit').textContent = on ? '✅ Done editing' : '✋ Move & edit layout';
};
$('#b-reset').onclick = () => { try { localStorage.removeItem('pos'); localStorage.removeItem('apps2'); } catch (e) {} location.reload(); };

// ---------- Wallpaper ----------
function applyBg(bg) {
  const ok = bg && ((bg.type === 'color' && /^#[0-9a-f]{6}$/i.test(bg.value)) ||
                    (bg.type === 'image' && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(bg.value)));
  if (!ok) bg = { type: 'color', value: '#000000' };
  document.body.style.background = bg.type === 'image' ? `#000 url("${bg.value}") center/cover no-repeat fixed` : bg.value;
}
applyBg(load('bg', { type: 'color', value: '#000000' }));
$('#b-black').onclick = () => { const b = { type: 'color', value: '#000000' }; save('bg', b); applyBg(b); };
$('#b-color').oninput = e => { const b = { type: 'color', value: e.target.value }; save('bg', b); applyBg(b); };
$('#b-wall').onclick = () => $('#file').click();
$('#file').onchange = e => {
  const f = e.target.files[0]; if (!f || !/^image\//.test(f.type)) return;
  const img = new Image();
  img.onload = () => {
    const s = Math.min(1, 1920 / img.width), c = document.createElement('canvas');
    c.width = img.width * s; c.height = img.height * s;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const b = { type: 'image', value: c.toDataURL('image/jpeg', 0.8) };
    if (save('bg', b)) applyBg(b); else alert('Image too large to save. Try a smaller one.');
  };
  img.src = URL.createObjectURL(f);
};

// ---------- Rat chasing the cursor ----------
const rat = $('#rat');
let mx = innerWidth / 2, my = innerHeight / 2, rx = 80, ry = 80, ang = 0, ratOn = load('rat', true);
rat.style.display = ratOn ? '' : 'none';
addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });
(function chase() {
  const dx = mx - rx, dy = my - ry, d = Math.hypot(dx, dy);
  if (d > 36) {
    const sp = Math.min(10, d * 0.07 + 1.2);
    rx += dx / d * sp; ry += dy / d * sp; ang = Math.atan2(dy, dx);
    rat.classList.add('run');
  } else rat.classList.remove('run');
  const flip = Math.abs(ang) > Math.PI / 2 ? ' scaleY(-1)' : '';
  rat.style.transform = `translate(${rx}px, ${ry}px) rotate(${ang}rad)${flip}`;
  requestAnimationFrame(chase);
})();
