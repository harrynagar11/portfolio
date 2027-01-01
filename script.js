const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const root = document.documentElement;

// Segment data from the project: [name, customers, revenue $M, colour]
const segments = [
  ['Champions',1291,11.84,'#3df2e0'], ['Loyal',1416,2.70,'#8f8cff'], ['At Risk',821,1.59,'#ffc857'],
  ['Lost',1524,0.65,'#ff4d9d'], ['New',442,0.39,'#7dff8a'], ['Need Attention',387,0.20,'#ff925c']
];

// Motion preference
let still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function setMotion() {
  root.classList.toggle('still', still);
  $('#motion').setAttribute('aria-pressed', still);
}
$('#motion').onclick = () => { still = !still; setMotion(); };
setMotion();

// 3D segment cloud (plain canvas, no libraries)
const canvas = $('#cloud'), ctx = canvas.getContext('2d');
const dots = segments.flatMap(([name, n,, colour], i) => {
  const a = i / segments.length * Math.PI * 2;
  return Array.from({length: Math.round(n / 10)}, () => {
    const u = Math.random() * 2 - 1, t = Math.random() * 6.283, r = Math.cbrt(Math.random()) * .38;
    const s = Math.sqrt(1 - u * u);
    return {name, colour, x: Math.cos(a) * .72 + r * s * Math.cos(t), y: (i % 2 ? .28 : -.28) + r * u, z: Math.sin(a) * .72 + r * s * Math.sin(t)};
  });
});
let angle = 0, mx = 0, my = 0, shown = [], active = null;
const born = performance.now();
function draw(now) {
  const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio, 2);
  if (canvas.width !== w * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
  if (!still) angle += .003;
  const grow = still ? 1 : Math.min(1, (now - born) / 2500), spread = 1 + (1 - grow) * 3;
  const c = Math.cos(angle + mx), s = Math.sin(angle + mx);
  shown = dots.map(d => {
    const x = d.x * c - d.z * s, z = d.x * s + d.z * c, y = d.y + z * (.25 + my), p = 2.4 / (2.4 - z);
    return {d, p, sx: w / 2 + x * p * w * .36 * spread, sy: h / 2 + y * p * w * .36 * spread};
  });
  for (const q of shown) {
    ctx.globalAlpha = active && q.d.name !== active ? .12 : Math.min(1, q.p * .65);
    ctx.fillStyle = q.d.colour; ctx.beginPath(); ctx.arc(q.sx, q.sy, 2.4 * q.p, 0, 7); ctx.fill();
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
canvas.onpointermove = e => {
  const hit = shown.find(q => Math.hypot(q.sx - e.offsetX, q.sy - e.offsetY) < 9);
  active = hit ? hit.d.name : null;
  const seg = segments.find(g => g[0] === active);
  $('#legend').textContent = seg ? `${seg[0]}: ${seg[1].toLocaleString('en-US')} customers, about $${seg[2]}M revenue` : 'Each dot is about 10 customers from my retail analysis. Hover a segment.';
};

// Mouse light, cursor, parallax and card tilt
addEventListener('pointermove', e => {
  if (still) return;
  for (const el of [$('#light'), $('#cursor')]) { el.style.left = e.clientX + 'px'; el.style.top = e.clientY + 'px'; }
  mx = (e.clientX / innerWidth - .5) * .8; my = (e.clientY / innerHeight - .5) * .3;
});
$$('.gallery button').forEach(card => {
  card.onpointermove = e => { if (!still) card.style.transform = `perspective(700px) rotateY(${(e.offsetX / card.clientWidth - .5) * 8}deg) rotateX(${(.5 - e.offsetY / card.clientHeight) * 8}deg)`; };
  card.onpointerleave = () => card.style.transform = '';
  card.onclick = () => { const img = card.querySelector('img'), big = $('#zoom img'); big.src = img.src; big.alt = img.alt; $('#zoom').showModal(); };
});
addEventListener('scroll', () => {
  $('#progress').style.width = scrollY / (root.scrollHeight - innerHeight) * 100 + '%';
  const cur = $$('section[id]').filter(s => s.getBoundingClientRect().top < innerHeight / 2).pop();
  $$('nav a').forEach(a => a.classList.toggle('on', !!cur && a.hash === '#' + cur.id));
}, {passive: true});

// Section reveals and counters
root.classList.add('js');
const seen = new IntersectionObserver(list => list.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('seen'); seen.unobserve(e.target);
  e.target.querySelectorAll('[data-n]').forEach(el => {
    const start = performance.now(), end = +el.dataset.n;
    const step = now => {
      const k = still ? 1 : Math.min(1, (now - start) / 1200);
      el.textContent = Math.round(end * k).toLocaleString('en-US');
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}), {threshold: .08});
$$('section:not(.hero)').forEach(s => seen.observe(s));

// Skill tree
$$('.branch button').forEach(b => b.onclick = b.onmouseenter = () => $('#info').textContent = `${b.textContent}: ${b.dataset.info}`);

// Case study tabs and segment chart
function bars(metric) {
  const i = metric === 'c' ? 1 : 2, max = Math.max(...segments.map(s => s[i]));
  $('#bars').innerHTML = segments.map(s => `<div class="bar"><span>${s[0]}</span><i style="width:${s[i] / max * 100}%"></i><b>${s[i].toLocaleString('en-US')}</b></div>`).join('');
}
bars('c');
const press = b => [...b.parentElement.children].forEach(x => x.setAttribute('aria-pressed', x === b));
$$('[data-tab]').forEach(b => b.onclick = () => { press(b); $$('.panel').forEach(p => p.hidden = p.id !== b.dataset.tab); });
$$('[data-metric]').forEach(b => b.onclick = () => { press(b); bars(b.dataset.metric); });


// Portfolio dashboard image zoom functionality
document.addEventListener("DOMContentLoaded", function () {

    const gallery = document.querySelector(".gallery");
    const zoomDialog = document.getElementById("zoom");
    const zoomImage = zoomDialog
        ? zoomDialog.querySelector("img")
        : null;

    if (!gallery || !zoomDialog || !zoomImage) {
        console.error("Gallery or zoom dialog not found.");
        return;
    }

    gallery.querySelectorAll("button").forEach(function (button) {

        button.addEventListener("click", function () {

            const image = button.querySelector("img");

            if (!image) return;

            zoomImage.src = image.src;
            zoomImage.alt = image.alt;

            if (!zoomDialog.open) {
                zoomDialog.showModal();
            }

        });

    });

});
