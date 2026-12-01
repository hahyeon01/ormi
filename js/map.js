/* 오르미 — 코스 지도 · 고도 프로필 · 제보 사진 · 산 그래픽 (모두 인라인 SVG) */
'use strict';

const POI_GLYPH = { toilet: 'WC', water: '약', shelter: '쉼', danger: '!' };
const POI_NAME = { toilet: '화장실', water: '약수터', shelter: '쉼터', danger: '위험 구간' };
let _svgId = 0;

function catmull(ctrl, closed, per = 14) {
  const n = ctrl.length, out = [];
  const P = i => closed ? ctrl[(i + n) % n] : ctrl[clamp(i, 0, n - 1)];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(closed ? out[0] : ctrl[n - 1]);
  return out;
}

const _geo = {};
function geom(c) {
  if (_geo[c.id]) return _geo[c.id];
  const r = rng(hash(c.id)), W = 340, H = 220;
  let ctrl = [], peaks = [], closed = false;
  if (c.shape === 'up') {
    const s = [44 + r() * 26, 186 + r() * 14], p = [252 + r() * 40, 50 + r() * 20];
    peaks = [p]; ctrl = [s];
    const n = 6, nx = -(p[1] - s[1]), ny = p[0] - s[0], L = Math.hypot(nx, ny);
    for (let i = 1; i < n; i++) {
      const t = i / n, off = (r() - 0.5) * 46 * (1 - t * 0.6);
      ctrl.push([s[0] + (p[0] - s[0]) * t + nx / L * off, s[1] + (p[1] - s[1]) * t + ny / L * off]);
    }
    ctrl.push(p);
  } else if (c.shape === 'loop') {
    closed = true;
    const cx = 160 + (r() - 0.5) * 24, cy = 134 + (r() - 0.5) * 12;
    peaks = [[cx + 96 + r() * 16, 56 + r() * 12]];
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 2.2, k = 1 + (r() - 0.5) * 0.26; ctrl.push([cx + Math.cos(a) * 96 * k, cy + Math.sin(a) * 50 * k]); }
  } else if (c.shape === 'traverse') {
    const p1 = [118 + r() * 18, 70 + r() * 14], p2 = [246 + r() * 18, 52 + r() * 14];
    peaks = [p1, p2];
    ctrl = [[28, 186], [72, 140 + r() * 10], p1, [184, 116 + r() * 12], p2, [292, 130 + r() * 10], [318, 188]];
  } else {
    peaks = [[206 + r() * 36, 48 + r() * 12]];
    ctrl = [[24, 172 + r() * 8]];
    for (let i = 1; i < 6; i++) ctrl.push([24 + i * 58, 158 + Math.sin(i * 1.3 + r() * 2) * 18]);
    ctrl.push([318, 150 + r() * 14]);
  }
  const pts = catmull(ctrl, closed);
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = lens[lens.length - 1];
  const at = t => {
    const L = clamp(t, 0, 1) * total;
    let i = 1; while (i < lens.length - 1 && lens[i] < L) i++;
    const a = pts[i - 1], b = pts[i], f = (L - lens[i - 1]) / ((lens[i] - lens[i - 1]) || 1);
    const dx = b[0] - a[0], dy = b[1] - a[1], dl = Math.hypot(dx, dy) || 1;
    return { x: a[0] + dx * f, y: a[1] + dy * f, nx: -dy / dl, ny: dx / dl };
  };
  const sub = (t0, t1) => { const o = []; for (let k = 0; k <= 16; k++) { const p = at(t0 + (t1 - t0) * k / 16); o.push([p.x, p.y]); } return o; };
  return (_geo[c.id] = { W, H, pts, peaks, closed, at, sub, total });
}

const pathD = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
function closedSmooth(pts) {
  const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let s = `M${mid(pts[n - 1], pts[0]).map(v => v.toFixed(1)).join(' ')}`;
  for (let i = 0; i < n; i++) { const m = mid(pts[i], pts[(i + 1) % n]); s += `Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${m[0].toFixed(1)} ${m[1].toFixed(1)}`; }
  return s + 'Z';
}
function rings(peaks, seed) {
  const r = rng(seed); let out = '';
  for (let k = 9; k >= 1; k--) {
    for (const [cx, cy] of peaks) {
      const rx = 10 + k * 24, ry = rx * 0.7, ph = r() * 6.3, amp = 0.07 + r() * 0.05, pts = [];
      for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, f = 1 + amp * Math.sin(a * 3 + ph) + 0.04 * Math.sin(a * 5 + ph * 2); pts.push([cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f]); }
      out += `<path d="${closedSmooth(pts)}" fill="${k % 2 ? 'var(--map-fill)' : 'var(--map-fill-2)'}" fill-opacity="${(0.25 + (9 - k) * 0.08).toFixed(2)}" stroke="var(--map-ring)" stroke-width="${k % 3 === 0 ? 1.1 : 0.6}"/>`;
    }
  }
  return out;
}
const lbl = (x, y, text, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${o.a || 'middle'}" font-size="${o.s || 10}" font-weight="${o.w || 600}" fill="var(--map-label)" stroke="var(--map-case)" stroke-width="3" paint-order="stroke" stroke-linejoin="round">${esc(text)}</text>`;

/* 코스 지도. opts: mini, reports(배열), meet(집결 장소 이름) */
function courseMap(c, opts = {}) {
  const g = geom(c), mt = MOUNTAIN[c.m], mini = !!opts.mini;
  let top = '';
  let s = `<svg class="map-svg" viewBox="0 0 ${g.W} ${g.H}" role="img" aria-label="${esc(c.name)} 코스 지도"><rect width="${g.W}" height="${g.H}" fill="var(--map-bg)"/>`;
  s += rings(g.peaks, hash(c.m + c.id));
  s += `<path d="${pathD(g.pts)}" fill="none" stroke="var(--map-case)" stroke-width="${mini ? 6 : 7}" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += `<path d="${pathD(g.pts)}" fill="none" stroke="var(--map-trail)" stroke-width="${mini ? 2.6 : 3}" stroke-linecap="round" stroke-linejoin="round"${c.shape === 'walk' ? ' stroke-dasharray="7 5"' : ''}/>`;
  for (const [t0, t1] of c.danger) s += `<path class="seg-danger" d="${pathD(g.sub(t0, t1))}" fill="none" stroke="var(--poi-danger)" stroke-width="${mini ? 3 : 4}" stroke-linecap="round" stroke-dasharray="2 4"/>`;
  g.peaks.forEach((p, i) => {
    const [x, y] = p;
    s += `<path d="M${x} ${y - 9}l7 11h-14z" fill="var(--map-trail)" stroke="var(--map-case)" stroke-width="1.5" stroke-linejoin="round"/>`;
    if (!mini) {
      const name = c.shape === 'traverse' ? (i === 0 ? '아차산 296m' : '용마산 348m') : (c.top >= mt.height - 5 ? `${mt.peak} ${mt.height}m` : `${c.top}m 지점`);
      const half = name.length * 4.6;
      top += x + half > g.W - 4 ? lbl(g.W - 4, y - 14, name, { s: 10, w: 700, a: 'end' }) : lbl(Math.max(half + 4, x), y - 14, name, { s: 10, w: 700 });
    }
  });
  /* 마커 배치: 시설·위험 표시는 등산로 아래쪽, 제보 핀은 위쪽. 서로 겹치면 바깥으로 밀어냄 */
  const st = g.at(0), en = g.at(1), loop = g.closed || c.from === c.to, twoEnds = !loop && c.shape !== 'up';
  const placed = [[st.x, st.y, 10]];
  if (twoEnds) placed.push([en.x, en.y, 10]);
  g.peaks.forEach(([x, y]) => placed.push([x, y - 3, 10]));
  const place = (t, r = 8) => {
    const q = g.at(clamp(t, 0.07, 0.93)), down = q.ny >= 0 ? 1 : -1;
    for (const side of [down, -down]) {
      for (let off = 13; off <= 45; off += 8) {
        const x = q.x + q.nx * off * side, y = q.y + q.ny * off * side;
        if (x < r + 2 || x > g.W - r - 2 || y < r + 2 || y > g.H - r - 2) continue;
        if (placed.every(([px, py, pr]) => Math.hypot(px - x, py - y) >= pr + r + 1)) { placed.push([x, y, r]); return [x, y]; }
      }
    }
    const x = q.x + q.nx * 13 * down, y = q.y + q.ny * 13 * down; placed.push([x, y, r]); return [x, y];
  };
  if (!mini) {
    const marks = [...c.pois.map(p => ({ t: p.t, type: p.type })), ...c.danger.map(([a, b]) => ({ t: (a + b) / 2, type: 'danger' }))].sort((a, b) => a.t - b.t);
    marks.forEach(p => {
      const [x, y] = place(p.t), fs = p.type === 'toilet' ? 6.5 : p.type === 'danger' ? 10 : 8;
      s += `<g class="poi-${p.type}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8" fill="var(--poi-${p.type})" stroke="var(--map-case)" stroke-width="2"/><text x="${x.toFixed(1)}" y="${(y + fs * 0.36).toFixed(1)}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="#FFFFFF">${POI_GLYPH[p.type]}</text></g>`;
    });
  }
  const mark = (q, t) => `<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${mini ? 6 : 9}" fill="var(--map-trail)" stroke="var(--map-case)" stroke-width="2"/>${mini ? '' : `<text x="${q.x.toFixed(1)}" y="${(q.y + 3.5).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="800" fill="var(--map-case)">${t}</text>`}`;
  if (loop) s += mark(st, '출');
  else { s += mark(st, '들'); if (twoEnds) s += mark(en, '날'); }
  if (!mini && opts.meet) s += `<g><rect x="38" y="10" width="${Math.min(260, 40 + opts.meet.length * 9.6).toFixed(0)}" height="22" rx="11" fill="var(--pin)" stroke="var(--pin-fg)" stroke-width="1"/><text x="50" y="25" font-size="10" font-weight="700" fill="var(--pin-fg)">집결 · ${esc(opts.meet)}</text></g>`;
  if (opts.reports && opts.reports.length) {
    const byPos = {};
    opts.reports.forEach(rp => { const k = Math.round(clamp(rp.t, 0.05, 0.86) * 10); (byPos[k] = byPos[k] || []).push(rp); });
    Object.entries(byPos).forEach(([k, list]) => {
      const q = g.at(Number(k) / 10), x = q.x, y = q.y - 4;
      s += `<g class="rpin"><path d="M${x.toFixed(1)} ${y.toFixed(1)}c-5-7-9-10-9-15a9 9 0 1 1 18 0c0 5-4 8-9 15z" fill="var(--pin)" stroke="var(--pin-fg)" stroke-width="1.4"/><text x="${x.toFixed(1)}" y="${(y - 12).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="800" fill="var(--pin-fg)">${list.length}</text></g>`;
    });
  }
  s += top;
  if (!mini) {
    s += `<g transform="translate(20 21)"><circle r="12" fill="var(--map-case)" fill-opacity=".85"/><path d="M0 -8l4 9-4-2.5-4 2.5z" fill="var(--map-label)"/><text y="9" text-anchor="middle" font-size="6.5" font-weight="800" fill="var(--map-label)">N</text></g>`;
    s += `<g transform="translate(${g.W - 92} ${g.H - 16})"><path d="M0 0h70" stroke="var(--map-label)" stroke-width="1.5"/><path d="M0 -3v6M70 -3v6M35 -2v4" stroke="var(--map-label)" stroke-width="1.2"/><text x="35" y="-6" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--map-label)" stroke="var(--map-case)" stroke-width="2.5" paint-order="stroke">코스 ${c.dist}km</text></g>`;
  }
  return s + '</svg>';
}

/* 고도 프로필 — 거리(km) × 고도(m), 같은 축척 */
function elevSeries(c, n = 48) {
  const r = rng(hash('e' + c.id)), out = [];
  const bump = (t, m, w) => Math.exp(-((t - m) ** 2) / (2 * w * w));
  for (let i = 0; i <= n; i++) {
    const t = i / n; let f;
    if (c.shape === 'up') f = Math.pow(t, 1.15) * (1 - 0.06 * Math.sin(t * 9));
    else if (c.shape === 'loop') f = 0.5 - 0.5 * Math.cos(2 * Math.PI * t);
    else if (c.shape === 'traverse') f = Math.max(bump(t, 0.32, 0.12) * 0.82, bump(t, 0.72, 0.12));
    else f = 0.45 + 0.4 * Math.sin(t * Math.PI * 2.6 + 0.6) * Math.sin(t * Math.PI);
    f = clamp(f + (r() - 0.5) * 0.04, 0, 1);
    out.push({ km: c.dist * t, e: Math.round(c.base + (c.top - c.base) * f) });
  }
  out[0].e = c.base;
  if (c.shape === 'up') out[n].e = c.top;
  return out;
}
function elevChart(c) {
  const S = elevSeries(c), W = 340, H = 120, L = 40, R = 10, T = 12, B = 24;
  const maxE = Math.ceil(Math.max(...S.map(p => p.e)) / 100) * 100, minE = Math.floor(Math.min(...S.map(p => p.e)) / 100) * 100;
  const x = km => L + (km / c.dist) * (W - L - R), y = e => T + (1 - (e - minE) / ((maxE - minE) || 1)) * (H - T - B);
  const line = S.map((p, i) => `${i ? 'L' : 'M'}${x(p.km).toFixed(1)} ${y(p.e).toFixed(1)}`).join('');
  const area = `${line}L${x(c.dist).toFixed(1)} ${y(minE).toFixed(1)}L${x(0).toFixed(1)} ${y(minE).toFixed(1)}Z`;
  const ticksY = []; for (let e = minE; e <= maxE; e += (maxE - minE > 400 ? 200 : 100)) ticksY.push(e);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.name)} 고도 프로필: 최저 ${c.base}m, 최고 ${Math.max(...S.map(p => p.e))}m">`;
  ticksY.forEach(e => { s += `<path d="M${L} ${y(e).toFixed(1)}H${W - R}" stroke="var(--line)" stroke-width="1"/><text x="${L - 6}" y="${(y(e) + 3.5).toFixed(1)}" text-anchor="end" font-size="9" fill="var(--muted)" font-family="var(--mono)">${e}m</text>`; });
  s += `<path d="${area}" fill="var(--ok-bg)"/><path d="${line}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/>`;
  [0, c.dist / 2, c.dist].forEach(km => { s += `<text x="${x(km).toFixed(1)}" y="${H - 6}" text-anchor="${km === 0 ? 'start' : km === c.dist ? 'end' : 'middle'}" font-size="9" fill="var(--muted)" font-family="var(--mono)">${km.toFixed(1)}km</text>`; });
  const top = S.reduce((a, b) => (b.e > a.e ? b : a));
  s += `<circle cx="${x(top.km).toFixed(1)}" cy="${y(top.e).toFixed(1)}" r="3.5" fill="var(--accent)" stroke="var(--surface)" stroke-width="1.5"/>`;
  return s + '</svg>';
}

/* 제보 사진 일러스트 (사진 첨부가 있는 예시 제보용) */
function scene(kind) {
  const id = `sc${++_svgId}`;
  const P = {
    ice: ['#BCD6EE', '#EEF5FB', '#8EA6B8', '#C8D6E1', '#F3F8FC'], fog: ['#C6C9CC', '#E6E7E8', '#AEB3B6', '#C9CCCE', '#DADCDD'],
    clear: ['#5DA9E6', '#D5EBFB', '#3F6E32', '#78A055', '#9BBF73'], queue: ['#8FC0EA', '#E2F0FB', '#6F6A5F', '#9B9484', '#B9B2A2'],
    mud: ['#B4C7D3', '#E6EDF1', '#5E7A4A', '#8AA36E', '#8A6A48'], parking: ['#B6CEE0', '#EAF2F8', '#6E8A5A', '#93AC7C', '#6E7378'],
    toilet: ['#C2DAEA', '#EEF5FA', '#6E8A5A', '#93AC7C', '#A8B894']
  }[kind] || ['#BCD6EE', '#EEF5FB', '#7A9A62', '#A3BE88', '#C2D4A8'];
  let s = `<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P[0]}"/><stop offset="1" stop-color="${P[1]}"/></linearGradient></defs>`;
  s += `<rect width="160" height="100" fill="url(#${id})"/>`;
  s += `<path d="M0 62 28 40l18 12 26-28 30 30 22-14 36 24v36H0z" fill="${P[3]}"/>`;
  s += `<path d="M0 78 34 58l24 10 30-22 34 26 38-14v42H0z" fill="${P[2]}"/>`;
  s += `<path d="M0 88c30-6 60-4 90 0s50 2 70-2v14H0z" fill="${P[4]}"/>`;
  if (kind === 'ice') s += `<path d="M14 92c14-5 30-4 44-1M70 94c18-4 36-3 52 0" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" fill="none" opacity=".9"/><path d="M118 70l4 6M124 66l2 7M112 74l5 4" stroke="#E8F2FA" stroke-width="2" stroke-linecap="round"/>`;
  if (kind === 'fog') s += `<rect y="30" width="160" height="40" fill="#FFFFFF" opacity=".55"/><rect y="52" width="160" height="22" fill="#FFFFFF" opacity=".45"/>`;
  if (kind === 'clear') s += `<circle cx="128" cy="20" r="8" fill="#FFF6CC"/><path d="M60 62h4v-8h3v8h3v-14h3v14h4v-6h3v6" stroke="#5E7F92" stroke-width="1.2" fill="none" opacity=".6"/>`;
  if (kind === 'queue') { for (let i = 0; i < 9; i++) s += `<circle cx="${62 + i * 7}" cy="${44 + Math.abs(4 - i) * 2.2}" r="2.4" fill="#2E2A24"/><rect x="${60.4 + i * 7}" y="${46 + Math.abs(4 - i) * 2.2}" width="3.2" height="6" rx="1.4" fill="${['#C0392B', '#2F6FAD', '#619111', '#E67E22'][i % 4]}"/>`; }
  if (kind === 'mud') s += `<path d="M40 100c10-12 30-14 44-12s26-6 36-14" stroke="#6B4E33" stroke-width="8" fill="none" stroke-linecap="round"/><ellipse cx="72" cy="90" rx="9" ry="3" fill="#4E3824" opacity=".6"/>`;
  if (kind === 'parking') { s += `<rect x="0" y="80" width="160" height="20" fill="#5D6166"/>`; for (let i = 0; i < 8; i++) s += `<rect x="${6 + i * 19}" y="83" width="15" height="9" rx="2" fill="${['#D9D9D9', '#2B2B2B', '#B03A2E', '#2F6FAD', '#F2F2F2', '#6E7378', '#D9D9D9', '#1F3A5F'][i]}"/>`; }
  if (kind === 'toilet') s += `<rect x="60" y="58" width="40" height="28" fill="#D9D2C3"/><path d="M56 60l24-12 24 12z" fill="#7A6A55"/><rect x="74" y="70" width="12" height="16" fill="#6E5D4A"/><text x="80" y="66" text-anchor="middle" font-size="7" font-weight="800" fill="#2F6FAD">WC</text>`;
  return s + '</svg>';
}

/* 세 산 높이 비교 (같은 축척) — 랜딩 이미지 브레이커 */
function ridgeCompare() {
  const W = 680, H = 300, G = 262, k = 200 / 836;
  const pk = [{ x: 170, h: 632, n: '관악산', p: '연주대' }, { x: 390, h: 836, n: '북한산', p: '백운대' }, { x: 572, h: 296, n: '아차산', p: '정상' }];
  const Y = h => G - h * k;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="관악산 632m, 북한산 836m, 아차산 296m를 같은 축척으로 비교한 그림">`;
  [200, 400, 600, 800].forEach(h => { s += `<path d="M44 ${Y(h)}H${W}" stroke="#D2FD9C" stroke-opacity=".16" stroke-dasharray="3 5"/><text x="38" y="${Y(h) + 4}" text-anchor="end" font-size="11" fill="#A3A3A3" font-family="var(--mono)">${h}m</text>`; });
  s += `<path d="M44 ${G}C90 ${G - 30} 110 ${Y(420)} 150 ${Y(560)}S200 ${Y(500)} 240 ${Y(380)}S330 ${Y(640)} 380 ${Y(800)}S440 ${Y(620)} 480 ${Y(420)}S540 ${Y(240)} 600 ${Y(220)}S650 ${G - 20} ${W} ${G}V${H}H44z" fill="#619111" opacity=".55"/>`;
  s += `<path d="M44 ${G}C80 ${G - 20} 120 ${Y(380)} 160 ${Y(600)}L${pk[0].x} ${Y(632)}L182 ${Y(590)}C210 ${Y(440)} 250 ${Y(330)} 290 ${Y(400)}S350 ${Y(700)} 380 ${Y(820)}L${pk[1].x} ${Y(836)}L402 ${Y(810)}C440 ${Y(600)} 480 ${Y(300)} 520 ${Y(210)}S555 ${Y(280)} ${pk[2].x} ${Y(296)}S610 ${Y(200)} 640 ${G - 18}S670 ${G} ${W} ${G}V${H}H44z" fill="#D2FD9C"/>`;
  s += `<path d="M44 ${G}H${W}" stroke="#D2FD9C" stroke-opacity=".4"/>`;
  pk.forEach(p => {
    const y = Y(p.h);
    s += `<path d="M${p.x} ${y - 6}V${y - 34}" stroke="#FFFFFF" stroke-width="1"/><circle cx="${p.x}" cy="${y}" r="4" fill="#394508" stroke="#FFFFFF" stroke-width="1.5"/>`;
    s += `<text x="${p.x}" y="${y - 54}" text-anchor="middle" font-size="16" font-weight="500" fill="#FFFFFF">${p.n}</text><text x="${p.x}" y="${y - 38}" text-anchor="middle" font-size="12" fill="#D2FD9C" font-family="var(--mono)">${p.p} ${p.h}m</text>`;
  });
  return s + '</svg>';
}

/* 산 카드 그림 — 봉우리 높이를 실제 고도 비율로 */
function mountainArt(mid, w = 180, h = 110) {
  const mt = MOUNTAIN[mid], k = 78 / 836, top = h - 14 - mt.height * k, cx = w * 0.58;
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="M0 ${h}V${h - 26}C30 ${h - 40} 50 ${top + 30} 80 ${top + 22}S120 ${h - 50} ${w} ${h - 36}V${h}z" fill="#619111" opacity=".7"/><path d="M0 ${h}V${h - 12}C40 ${h - 18} ${cx - 34} ${top + 18} ${cx} ${top}S${cx + 40} ${h - 30} ${w} ${h - 16}V${h}z" fill="#D2FD9C"/><circle cx="${cx}" cy="${top}" r="3" fill="#394508"/><text x="${cx}" y="${top - 8}" text-anchor="middle" font-size="11" font-weight="600" fill="#D2FD9C" font-family="var(--mono)">${mt.height}m</text></svg>`;
}
