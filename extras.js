// ---------- Hover-to-open settings ----------
const st = $('#settings'); let hideT;
st.addEventListener('mouseenter', () => { clearTimeout(hideT); $('#panel').hidden = false; });
st.addEventListener('mouseleave', () => { hideT = setTimeout(() => { $('#panel').hidden = true; }, 300); });
$('#gear').onclick = () => { $('#panel').hidden = false; };

// ---------- Chaser: rat / dragon / both ----------
const cv = $('#dragon'), cx = cv.getContext('2d');
const fit = () => { cv.width = innerWidth; cv.height = innerHeight; }; fit(); addEventListener('resize', fit);
function setMode(m) {
  save('chaser', m); $('#chaser').value = m;
  rat.style.display = (m === 'rat' || m === 'both') ? '' : 'none';
  cv.style.display = (m === 'dragon' || m === 'both') ? '' : 'none';
}
$('#chaser').onchange = e => setMode(e.target.value);
{ const m = load('chaser', 'rat'); setMode(['rat', 'dragon', 'both', 'none'].includes(m) ? m : 'rat'); }

const N = 40, GAP = 7, seg = Array.from({ length: N }, (_, i) => ({ x: 60 - i * GAP, y: 140 })); let t = 0;
(function dragon() {
  if (cv.style.display !== 'none') {
    t += 0.25;
    const h = seg[0], dx = mx - h.x, dy = my - h.y, d = Math.hypot(dx, dy);
    if (d > 50) { const sp = Math.min(9, d * 0.06 + 1.5); h.x += dx / d * sp; h.y += dy / d * sp; }
    for (let i = 1; i < N; i++) {
      const p = seg[i - 1], s = seg[i], ex = p.x - s.x, ey = p.y - s.y, e = Math.hypot(ex, ey) || 1;
      if (e > GAP) { s.x += ex / e * (e - GAP); s.y += ey / e * (e - GAP); }
    }
    cx.clearRect(0, 0, cv.width, cv.height);
    const pt = i => {
      const a = seg[Math.max(i - 1, 0)], b = seg[Math.min(i + 1, N - 1)], ang = Math.atan2(a.y - b.y, a.x - b.x), w = Math.sin(t - i * 0.55) * 3;
      return { x: seg[i].x - Math.sin(ang) * w, y: seg[i].y + Math.cos(ang) * w, ang };
    };
    for (let i = N - 1; i >= 1; i--) {
      const p = pt(i), r = 2 + 4.5 * (1 - i / N);
      cx.fillStyle = i % 4 < 2 ? '#c1121f' : '#e5383b';
      cx.beginPath(); cx.arc(p.x, p.y, r, 0, 7); cx.fill();
      if (i % 3 === 0) { cx.fillStyle = '#ffd166'; cx.beginPath(); cx.arc(p.x, p.y, r * 0.4, 0, 7); cx.fill(); }
    }
    const p = pt(0);
    cx.save(); cx.translate(p.x, p.y); cx.rotate(Math.atan2(seg[0].y - seg[1].y, seg[0].x - seg[1].x));
    cx.fillStyle = '#c1121f'; cx.beginPath(); cx.ellipse(2, 0, 11, 6.5, 0, 0, 7); cx.fill();
    cx.strokeStyle = '#ffd166'; cx.lineWidth = 2; cx.lineCap = 'round';
    cx.beginPath(); cx.moveTo(-3, -5); cx.lineTo(-10, -11); cx.moveTo(-3, 5); cx.lineTo(-10, 11); cx.stroke();   // horns
    cx.lineWidth = 1.2; cx.beginPath(); cx.moveTo(9, -2); cx.quadraticCurveTo(16, -9, 22, -5); cx.moveTo(9, 2); cx.quadraticCurveTo(16, 9, 22, 5); cx.stroke(); // whiskers
    cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(4, -3, 2.2, 0, 7); cx.arc(4, 3, 2.2, 0, 7); cx.fill();
    cx.fillStyle = '#000'; cx.beginPath(); cx.arc(4.6, -3, 1, 0, 7); cx.arc(4.6, 3, 1, 0, 7); cx.fill();
    cx.restore();
  }
  requestAnimationFrame(dragon);
})();
