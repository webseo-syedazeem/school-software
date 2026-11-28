/* SVG chart helpers: spark, area, bar, donut, ring. Colors come from CSS tokens. */
let _u = 0;
const CHARTS = {};
const fmtN = n => Math.round(n).toLocaleString('en-US');
const C = { b: 'var(--c-brand)', t: 'var(--c-teal)', a: 'var(--c-amber)', r: 'var(--c-rose)', v: 'var(--c-violet)', g: 'var(--c-green)' };

function spark(data, color = C.b, w = 120, h = 40) {
  if (!data || data.length < 2) return '';
  const id = 'sg' + (++_u), lo = Math.min(...data), hi = Math.max(...data), r = (hi - lo) || 1;
  const pts = data.map((v, i) => [i / (data.length - 1) * w, h - 5 - ((v - lo) / r) * (h - 12)]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
  const l = pts[pts.length - 1];
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".3"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path class="fade" d="${d}L${w} ${h}L0 ${h}Z" fill="url(#${id})"/><path class="draw" pathLength="1" d="${d}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle class="pop" cx="${l[0]}" cy="${l[1]}" r="3" fill="${color}"/></svg>`;
}

function smooth(pts) {
  return pts.map((p, i) => {
    if (!i) return `M${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    const q = pts[i - 1], mx = (q[0] + p[0]) / 2;
    return `C${mx.toFixed(1)} ${q[1].toFixed(1)} ${mx.toFixed(1)} ${p[1].toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  }).join('');
}

function frame(labels, series, o, kind) {
  const w = o.w || 680, h = o.h || 270, pad = { l: o.padL || 46, r: 18, t: 16, b: 32 };
  const fy = o.fmtY || (v => fmtN(v));
  const all = series.flatMap(s => s.data.concat(s.band ? s.band.flat() : []));
  let lo = o.min != null ? o.min : Math.min(...all), hi = o.max != null ? o.max : Math.max(...all);
  if (kind === 'bar') lo = o.min != null ? o.min : 0;
  if (o.min == null && kind === 'area') { const sp = (hi - lo) || 1; lo -= sp * .18; hi += sp * .18; }
  if (kind === 'bar' && o.max == null) hi = (hi || 1) * 1.12;
  if (hi === lo) { hi = lo + 1; }
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const n = labels.length;
  const X = kind === 'bar' ? (i => pad.l + (i + .5) * iw / n) : (i => n > 1 ? pad.l + i / (n - 1) * iw : pad.l + iw / 2);
  const Y = v => pad.t + ih - (v - lo) / (hi - lo) * ih;
  let g = '';
  for (let i = 0; i <= 4; i++) { const v = lo + (hi - lo) * i / 4, y = Y(v); g += `<line class="grid" x1="${pad.l}" x2="${w - pad.r}" y1="${y}" y2="${y}"/><text class="axis" x="${pad.l - 9}" y="${y + 4}" text-anchor="end">${fy(v)}</text>`; }
  labels.forEach((l, i) => { if (n <= 8 || i % 2 === 0) g += `<text class="axis" x="${X(i)}" y="${h - 9}" text-anchor="middle">${l}</text>`; });
  return { w, h, pad, iw, ih, n, X, Y, g, lo, hi, fy };
}

function wrapChart(id, svg, labels, series, f, kind) {
  CHARTS[id] = { labels, series, f, kind };
  return `<div class="chart" data-cid="${id}">${svg}<div class="tip"></div></div>`;
}

function areaChart(labels, series, o = {}) {
  const f = frame(labels, series, o, 'area'), id = 'c' + (++_u);
  let body = '';
  series.forEach((s, k) => {
    const pts = s.data.map((v, i) => [f.X(i), f.Y(v)]);
    const d = smooth(pts), gid = id + 'g' + k, col = s.color || C.b;
    if (s.band) { // forecast confidence band
      const up = s.band.map((b, i) => [f.X(i), f.Y(b[1])]), dn = s.band.map((b, i) => [f.X(i), f.Y(b[0])]).reverse();
      body += `<path class="fade" d="${smooth(up)}L${dn[0][0]} ${dn[0][1]}${smooth(dn).replace(/^M[^C]*/, '')}Z" fill="${col}" opacity=".14"/>`;
    }
    if (k === 0 && o.fill !== false) body += `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".3"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs><path class="fade" d="${d}L${f.X(f.n - 1)} ${f.Y(f.lo)}L${f.X(0)} ${f.Y(f.lo)}Z" fill="url(#${gid})"/>`;
    body += `<path class="draw" pathLength="1" d="${d}" fill="none" stroke="${col}" stroke-width="2.6" stroke-linecap="round" ${s.dash ? 'stroke-dasharray="6 6"' : ''} style="${s.dash ? 'animation:none' : ''}"/>`;
    const l = pts[pts.length - 1];
    body += `<circle class="pop" cx="${l[0]}" cy="${l[1]}" r="4.5" fill="${col}" stroke="var(--surface)" stroke-width="2"/>`;
  });
  const svg = `<svg viewBox="0 0 ${f.w} ${f.h}" role="img" aria-label="${o.label || 'Trend chart'}">${f.g}<line class="cursor" y1="${f.pad.t}" y2="${f.h - f.pad.b}" x1="0" x2="0"/>${body}</svg>`;
  return wrapChart(id, svg, labels, series, f, 'area');
}

function barChart(labels, series, o = {}) {
  const f = frame(labels, series, o, 'bar'), id = 'c' + (++_u);
  const band = f.iw / f.n, bw = Math.min(34, band * .66 / series.length), gap = 5;
  let body = '';
  series.forEach((s, k) => s.data.forEach((v, i) => {
    const total = series.length * bw + (series.length - 1) * gap, x = f.X(i) - total / 2 + k * (bw + gap), y = f.Y(v);
    body += `<rect class="bar" style="--d:${i * 55 + k * 90}ms" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw}" height="${Math.max(0, f.Y(f.lo) - y).toFixed(1)}" rx="7" fill="${s.color || C.b}"/>`;
  }));
  const svg = `<svg viewBox="0 0 ${f.w} ${f.h}" role="img" aria-label="${o.label || 'Bar chart'}">${f.g}${body}</svg>`;
  return wrapChart(id, svg, labels, series, f, 'bar');
}

function donut(parts, { size = 170, thick = 20, center = '', sub = '' } = {}) {
  const r = (size - thick) / 2, c = size / 2, tot = parts.reduce((a, p) => a + p.v, 0) || 1;
  let off = 0, segs = '';
  parts.forEach((p, i) => {
    const pc = p.v / tot * 100;
    segs += `<circle class="seg" style="animation-delay:${i * 120}ms" cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${p.c}" stroke-width="${thick}" pathLength="100" stroke-dasharray="${Math.max(0, pc - 1.4).toFixed(2)} 100" stroke-dashoffset="${(-off).toFixed(2)}" stroke-linecap="round"><title>${p.l}: ${p.v}</title></circle>`;
    off += pc;
  });
  return `<div class="donut" style="position:relative;width:${size}px;max-width:100%;margin-inline:auto"><svg viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg);display:block;width:100%" role="img" aria-label="Distribution chart"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--line)" stroke-width="${thick}" opacity=".5"/>${segs}</svg><div class="ctr"><div><b>${center}</b><small>${sub}</small></div></div></div>`;
}

function ring(val, { size = 56, thick = 7, color = C.b, text = true, suf = '' } = {}) {
  const r = (size - thick) / 2, c = size / 2;
  return `<div class="ring" style="position:relative;width:${size}px;height:${size}px;flex:none"><svg viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg);display:block"><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--line)" stroke-width="${thick}"/><circle class="fg" cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${color}" stroke-width="${thick}" pathLength="100" stroke-dasharray="${val} 100" stroke-linecap="round"/></svg>${text ? `<div class="ctr"><b style="font-size:${size > 80 ? 1.5 : .8}rem">${Math.round(val)}${suf}</b></div>` : ''}</div>`;
}

function wireCharts(root) {
  root.querySelectorAll('.chart[data-cid]').forEach(el => {
    const c = CHARTS[el.dataset.cid]; if (!c || el._w) return; el._w = 1;
    const svg = el.querySelector('svg'), tip = el.querySelector('.tip'), cur = el.querySelector('.cursor');
    el.addEventListener('mousemove', e => {
      const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * c.f.w;
      let i = c.kind === 'bar' ? Math.floor((x - c.f.pad.l) / (c.f.iw / c.f.n)) : Math.round((x - c.f.pad.l) / c.f.iw * (c.f.n - 1));
      i = Math.max(0, Math.min(c.f.n - 1, i));
      const px = c.f.X(i) / c.f.w * r.width;
      if (cur) { cur.setAttribute('x1', c.f.X(i)); cur.setAttribute('x2', c.f.X(i)); }
      tip.innerHTML = `<b>${c.labels[i]}</b>` + c.series.map(s => `<div><i style="background:${s.color || C.b}"></i>${s.name || ''} ${c.f.fy(s.data[i])}${s.suffix || ''}</div>`).join('');
      tip.style.left = px + 'px'; tip.style.top = (c.kind === 'bar' ? c.f.Y(Math.max(...c.series.map(s => s.data[i]))) / c.f.h * r.height : 30) + 'px'; tip.style.opacity = 1;
    });
    el.addEventListener('mouseleave', () => { tip.style.opacity = 0; });
  });
}

function countUp(root) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'off';
  root.querySelectorAll('[data-count]').forEach(el => {
    const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), pre = el.dataset.pre || '', suf = el.dataset.suf || '', dur = 1300;
    if (still) { el.textContent = pre + (dec ? to.toFixed(dec) : Math.round(to).toLocaleString('en-US')) + suf; return; }
    const t0 = performance.now();
    const step = t => {
      const p = Math.min(1, (t - t0) / dur), e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p), v = to * e;
      el.textContent = pre + (dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US')) + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
const num = (v, o = {}) => `<span class="num" data-count="${v}" data-dec="${o.dec || 0}" data-pre="${o.pre || ''}" data-suf="${o.suf || ''}">${o.pre || ''}${o.dec ? v.toFixed(o.dec) : v.toLocaleString('en-US')}${o.suf || ''}</span>`;
