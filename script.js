/* ===== EDIT HERE =====
   Media path: media/<folder>/1 = video, media/<folder>/2, 3, ... = photos.
   The loader tries each extension below, and stops at the first missing photo number. */
const VIDEO_EXT = ['mp4', 'mov', 'webm', 'm4v', 'ogv', 'mkv', 'MP4', 'MOV'];
const IMAGE_EXT = ['jpg', 'jpeg', 'png', 'webp', 'JPG', 'JPEG', 'PNG'];

const PROJECTS = [
  {name: 'Autonomous Lunar Rover', folder: 'lunar',  dates: '2025 – 2026', role: 'Excavation Team Member', details: "Contributed to CMU Moon Miners' lunar excavation rover for the NASA Lunabotics Competition, focusing on the mechanical design of its excavation subsystem. Took ownership of the bucket excavator from initial concepts through prototyping, testing, and final manufacturing, developing a design that improved material collection performance and helped the team earn the Best Presentation Award for a Rookie Team in 2026. Framed a major problem we had, jagged ladder motion, as an optimization of geometry, then exceeded it with a new design: semicircular sprocket teeth on the belt, based on the geometry of a chain and sprocket but applied to a belt instead, similar to a GT timing belt. The geometry is extremely smooth and optimal, and it makes this the first bucket ladder in the Lunabotics competition to have this feature."},
  {name: 'Automatic Motorized Vise', folder: 'vise',  dates: '2026 – 2026', role: 'Electrical and Controls Lead', details: 'Designed and built an automated vise intended to make workpiece clamping more accessible for individuals with hand and wrist tendinitis. Developed the complete electromechanical system, combining custom control software, motorized actuation, and multiple sensors to regulate clamping force and position while maintaining user control and operational safety. Questioned how much safety the vise needed: the initial plan was only an e-stop and a manual retract button. Went beyond it by using the existing time-of-flight sensor to also detect large distance fluctuations and report anomalies, such as a hand entering the jaw during the closing phase. This cut the possibility of injury from 20% to less than 1%.'},
  {name: 'Hip Exoskeleton', folder: 'exo',     dates: '2025 – 2026', role: 'Undergraduate Researcher', details: "Worked on developing wearable assistive technology designed to improve mobility and support natural human movement at CMU's MetaMobility Lab. Contributed to both the software and mechanical development of hip exoskeletons, from processing sensor data and developing gait-prediction methods to redesigning physical components for better ergonomics, alignment, and weight. Questioned the requirement to only detect anomalous data, such as cross-stepping on the treadmill, and feed it into the model. Exceeded it by creating an algorithm that plots a corrected ground-truth torque, giving the model output a source of truth to compare against. The algorithm detected 99% of anomalies in the ground-truth torque. The next step is to integrate it more closely with the model output."},
  {name: 'Combat Robot', folder: 'combat',     dates: '2025 – 2026', role: 'Mechanical Lead', details: 'Initiated and managed the development of a new beetleweight combat robot project within CMU Combat Robotics. Directed the mechanical development of a 3 lb undercutter, bringing together custom chassis design, material selection, weapon engineering, and manufacturing to create a robot built for competition in the National Havoc Robot League. It is the first undercutter robot in the club\'s history. Built within a strict $500 budget, it still fit in all of its features and a high-impact weapon that weighs more than the weapon on a traditional vertical spinner built under the same constraint.'},
  {name: 'FRC Robot', folder: 'frc',           dates: '2021 – 2024', role: 'Electrical and Controls Lead', details: 'Served as a controls leader for FRC Team 5123, overseeing the development of robot software and electrical control systems. Led a team of student programmers and worked on autonomous navigation, sensor integration, and motion control, helping the team win the 2023 FRC NYC Regional Championship. Was the first controls lead in the history of the team to experiment with computer vision, odometry, and simulation.'}
];
/* ===== END EDIT ===== */

const $ = s => document.querySelector(s);
const list = $('#list'), right = $('#right'), detail = $('#detail'), empty = $('#empty'), hint = $('#hint');
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
const canHover = () => matchMedia('(hover:hover) and (min-width:769px)').matches;
const isMobile = () => matchMedia('(max-width:768px)').matches;
const GL = '01#@%&*+=<>/\\|[]{}';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const slug = p => p.name.toLowerCase().replace(/\s+/g, '-');

/* Terminal scramble: each text node resolves left to right from random glyphs. */
function scramble(root, dur = 450, delay = 0) {
  if (reduce) return;
  const nodes = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) if (w.currentNode.nodeValue.trim()) nodes.push([w.currentNode, w.currentNode.nodeValue]);
  nodes.forEach(([n]) => n.nodeValue = n.nodeValue.replace(/\S/g, ' '));
  const t0 = performance.now() + delay;
  (function tick(now) {
    const p = Math.max(0, Math.min(1, (now - t0) / dur));
    nodes.forEach(([n, o]) => {
      let out = '';
      for (let i = 0; i < o.length; i++) {
        const c = o[i];
        out += (c === ' ' || c === '\n') ? c : (i / o.length < p ? c : (now < t0 ? ' ' : GL[Math.random() * GL.length | 0]));
      }
      n.nodeValue = out;
    });
    if (p < 1) requestAnimationFrame(tick); else nodes.forEach(([n, o]) => n.nodeValue = o);
  })(performance.now());
}

/* Menu */
const DOTS = '.'.repeat(120);
PROJECTS.forEach((p, i) => {
  const li = document.createElement('li');
  li.innerHTML = `<button class="proj" data-i="${i}"><span class="n">${esc(p.name)}</span><span class="dots">${DOTS}</span><span class="dt">${esc(p.dates)}</span></button>`;
  list.appendChild(li);
});
const btns = [...document.querySelectorAll('.proj')];
let selected = -1, shown = -1;

/* Find photos 2, 3, ... by trying each extension; stop at the first missing number. */
const photoCache = {};
function probe(url) {
  return new Promise(res => { const im = new Image(); im.onload = () => res(true); im.onerror = () => res(false); im.src = url; });
}
async function findPhotos(folder, onFound, stillShown) {
  if (photoCache[folder]) { photoCache[folder].forEach(onFound); return; }
  const found = [];
  for (let n = 2; ; n++) {
    let hit = null;
    for (const ext of IMAGE_EXT) {
      const url = `media/${folder}/${n}.${ext}`;
      if (await probe(url)) { hit = url; break; }
    }
    if (!hit) break;
    found.push(hit);
    if (stillShown()) onFound(hit);
    if (!stillShown()) { /* keep scanning is cheap, but stop caching partial lists */ return; }
  }
  photoCache[folder] = found;
}

function render(i) {
  if (i === shown) return;
  shown = i;
  const p = PROJECTS[i];
  const srcs = VIDEO_EXT.map(e => `<source src="media/${p.folder}/1.${e}">`).join('');
  detail.innerHTML =
    `<video class="media" autoplay loop muted playsinline preload="auto">${srcs}</video>` +
    `<div class="tbl"><div class="t"><b>${esc(p.name)}</b><span class="role">${esc(p.role)}</span></div><div class="d">${p.details.split(/(?<=[.!?])\s+/).map(s => `<p>${esc(s)}</p>`).join('')}</div></div>` +
    `<div class="photos"></div>`;
  detail.classList.add('on'); empty.style.display = 'none';
  right.scrollTop = 0;
  const v = detail.querySelector('video');
  v.addEventListener('error', () => {}, true);
  v.querySelectorAll('source').forEach(s => s.addEventListener('error', () => {
    if (s === v.querySelector('source:last-child')) v.remove();
  }));
  scramble(detail.querySelector('.tbl'), 500);
  const box = detail.querySelector('.photos');
  findPhotos(p.folder, url => {
    const img = document.createElement('img');
    img.className = 'media'; img.src = url; img.alt = `${p.name} photo`;
    box.appendChild(img);
  }, () => shown === i);
}
function clear() { shown = -1; detail.classList.remove('on'); detail.innerHTML = ''; empty.style.display = ''; }
function mark() { btns.forEach((b, i) => b.classList.toggle('sel', i === selected)); }
function select(i) {
  selected = i; mark(); render(i); hint.style.display = 'none';
  if (isMobile()) right.classList.add('open');
  history.replaceState(null, '', '#' + encodeURIComponent(slug(PROJECTS[i])));
}
function closeMobile() { right.classList.remove('open'); }

btns.forEach((b, i) => {
  b.addEventListener('click', () => select(i));
  b.addEventListener('mouseenter', () => { if (canHover()) render(i); });
  b.addEventListener('focus', () => { if (canHover()) render(i); });
  b.addEventListener('mouseleave', () => { if (canHover()) selected >= 0 ? render(selected) : clear(); });
});
$('#close').addEventListener('click', closeMobile);
$('#resume').addEventListener('click', e => { if (e.currentTarget.getAttribute('href') === '#') e.preventDefault(); });
/* Lightbox */
const lb = $('#lb'), lbm = $('#lbm');
function openLb(el) {
  lbm.innerHTML = '';
  let n;
  if (el.tagName === 'VIDEO') {
    n = document.createElement('video');
    n.src = el.currentSrc || (el.querySelector('source') || {}).src;
    n.controls = true; n.autoplay = true; n.loop = true; n.playsInline = true;
  } else { n = document.createElement('img'); n.src = el.src; n.alt = el.alt; }
  lbm.appendChild(n); lb.hidden = false;
}
function closeLb() { lb.hidden = true; lbm.innerHTML = ''; }
detail.addEventListener('click', e => { const m = e.target.closest('.media'); if (m) openLb(m); });
$('#lbx').addEventListener('click', closeLb);
lb.addEventListener('click', e => { if (e.target === lb || e.target === lbm) closeLb(); });

addEventListener('keydown', e => {
  if (e.key === 'Escape' && !lb.hidden) { closeLb(); return; }
  if (e.key === 'Escape') { closeMobile(); selected = -1; mark(); clear(); return; }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const d = e.key === 'ArrowDown' ? 1 : -1, cur = btns.indexOf(document.activeElement);
    btns[(cur < 0 ? (selected < 0 ? (d > 0 ? 0 : btns.length - 1) : selected + d) : cur + d + btns.length) % btns.length].focus();
  }
});

/* Glitch: moving the cursor over the ASCII heats nearby characters. They flicker through random glyphs,
   then cool and settle back to normal in about 1 second after the cursor stops. */
function initGlitch() {
  if (reduce) return;
  const pre = $('#ascii'), text = pre.textContent, spans = [];
  pre.textContent = '';
  for (const ch of text) {
    if (ch === '\n' || ch === ' ') { pre.append(ch); continue; }
    const s = document.createElement('span'); s.textContent = ch; pre.append(s); spans.push({s, ch, heat: 0});
  }
  const G = '01#@%&*+=<>/\\|[]{}█▓▒░', TICK = 55, FADE = 1000;  // FADE = ms for full heat to cool
  let mx = -9999, my = -9999, lastMove = -1e9, running = false, last = 0;
  function frame(t) {
    if (t - last >= TICK) {
      last = t;
      const moving = t - lastMove < 150;
      const R = (spans[0].s.getBoundingClientRect().width || 8) * 6;
      let busy = moving;
      for (const it of spans) {
        if (moving) {
          const r = it.s.getBoundingClientRect();
          const d = Math.hypot(r.left + r.width / 2 - mx, r.top + r.height / 2 - my);
          if (d < R) it.heat = Math.max(it.heat, 1 - 0.7 * d / R);
        }
        if (it.heat > 0) {
          it.heat -= TICK / FADE * (0.4 + Math.random() * 1.2);
          if (it.heat > 0) {
            busy = true;
            it.s.textContent = Math.random() < Math.min(1, it.heat * 1.3) ? G[Math.random() * G.length | 0] : it.ch;
          } else { it.heat = 0; it.s.textContent = it.ch; }
        }
      }
      if (!busy) { running = false; return; }
    }
    requestAnimationFrame(frame);
  }
  addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY; lastMove = performance.now();
    if (!running) { running = true; requestAnimationFrame(frame); }
  }, {passive: true});
  document.addEventListener('mouseleave', () => { lastMove = -1e9; });
}

/* Boot: ASCII prints row by row, then the rest prints in order. */
(function boot() {
  const pre = $('#ascii'), items = [...document.querySelectorAll('.boot'), ...btns];
  const rows = pre.textContent.split('\n'); let r = 0;
  document.documentElement.style.setProperty('--aw', Math.max(...rows.map(x => x.trimEnd().length)) + 'ch');
  if (reduce) { openFromHash(); return; }
  pre.textContent = '';
  items.forEach(el => el.style.visibility = 'hidden');
  (function printAscii() {
    if (r < rows.length) { pre.textContent += (r ? '\n' : '') + rows[r++]; setTimeout(printAscii, 60); }
    else { initGlitch(); items.forEach((el, k) => setTimeout(() => {
      el.style.visibility = 'visible'; scramble(el, 380);
      if (k === items.length - 1) openFromHash();
    }, k * 110)); }
  })();
})();

function openFromHash() {
  const h = decodeURIComponent(location.hash.slice(1));
  const i = PROJECTS.findIndex(p => slug(p) === h);
  if (i >= 0) select(i);
  else if (!isMobile()) select(0);
}
