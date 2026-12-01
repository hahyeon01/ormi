/* 오르미 — 코스 지도(OpenStreetMap 실제 지도 + 대체 그림) · 고도 프로필 · 제보 사진 · 산 그래픽 */
'use strict';

const POI_GLYPH = { toilet: 'WC', water: '약', shelter: '쉼', danger: '!' };
const POI_NAME = { toilet: '화장실', water: '약수터', shelter: '쉼터', danger: '위험 구간' };
let _svgId = 0;

/* ---------- 실제 경로 합치기 ----------
   trails.js(OpenStreetMap 등산로 + 고도)의 거리·고도·시설·위험 구간으로 코스 정보를 바꿈.
   지형 데이터(SRTM)는 바위 정상 높이를 낮게 잡아서, 정상까지 가는 코스는 알려진 정상 높이에 맞춰 보정 */
(function applyTrails() {
  if (typeof TRAILS === 'undefined') return;
  for (const c of COURSES) {
    const t = TRAILS[c.id]; if (!t) continue;
    const summit = c.shape === 'traverse' || /정상$/.test(c.to);
    const top = summit ? c.top : t.peak;
    const effort = (km, up) => km + Math.max(0, up) / 100;   // 예상 시간은 원래 속도 그대로 거리·오르막에 맞춰 조정
    const min = Math.max(20, Math.round(c.min * effort(t.dist, top - t.base) / effort(c.dist, c.top - c.base) / 5) * 5);
    const path = summit && t.peak > t.base ? t.path.map(([la, lo, e]) => [la, lo, Math.min(top, Math.round(e + (top - t.peak) * (e - t.base) / (t.peak - t.base)))]) : t.path;
    if (summit && c.shape === 'up') path[path.length - 1] = [...path[path.length - 1].slice(0, 2), top];   // 정상 코스의 끝점 = 정상
    Object.assign(c, { path, dist: t.dist, base: t.base, top, min, pois: t.pois, danger: t.danger });
  }
})();

/* 위도·경도 경로 위 거리 계산 */
const distM = (a, b) => Math.hypot((b[0] - a[0]) * 111320, (b[1] - a[1]) * 111320 * Math.cos((a[0] + b[0]) / 2 * Math.PI / 180));
const _line = {};
function trailLine(c) {
  if (_line[c.id]) return _line[c.id];
  const P = c.path, cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + distM(P[i - 1], P[i]));
  const total = cum[cum.length - 1] || 1;
  const seg = d => { let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; return [i, (d - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1)]; };
  const at = t => { const [i, f] = seg(clamp(t, 0, 1) * total), a = P[i - 1], b = P[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
  const sub = (t0, t1) => { const o = [at(t0)]; for (let i = 0; i < P.length; i++) { const t = cum[i] / total; if (t > t0 && t < t1) o.push(P[i]); } o.push(at(t1)); return o.map(p => [p[0], p[1]]); };
  /* 봉우리: 가장 높은 지점 (종주 코스는 그 지점에서 떨어진 곳의 최고점도) */
  const hi = ok => P.reduce((best, p, i) => (ok(i) && (best < 0 || p[2] > P[best][2]) ? i : best), -1);
  const p1 = hi(() => true), peaks = [p1];
  if (c.shape === 'traverse') { const p2 = hi(i => Math.abs(cum[i] - cum[p1]) > total * 0.2); if (p2 >= 0) peaks.push(p2); }
  peaks.sort((a, b) => a - b);
  return (_line[c.id] = { cum, total, at, sub, peaks: peaks.map(i => cum[i] / total) });
}

/* 대체 그림(SVG)·목록 썸네일용: 실제 경로를 그대로 축소해서 그림 */
const _geo = {};
function geom(c) {
  if (_geo[c.id]) return _geo[c.id];
  const W = 340, H = 220, PAD = 24, kx = Math.cos(c.path[0][0] * Math.PI / 180);
  const raw = c.path.map(p => [p[1] * kx, -p[0]]);
  const xs = raw.map(p => p[0]), ys = raw.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = Math.min((W - 2 * PAD) / ((x1 - x0) || 1e-6), (H - 2 * PAD) / ((y1 - y0) || 1e-6));
  const ox = (W - (x1 - x0) * s) / 2, oy = (H - (y1 - y0) * s) / 2;
  const pts = raw.map(([x, y]) => [ox + (x - x0) * s, oy + (y - y0) * s]);
  const lens = [0];
  for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = lens[lens.length - 1] || 1, L = trailLine(c);
  /* t는 실제 거리 비율 → 같은 실제 거리의 그림 위 지점 */
  const at = t => {
    const d = clamp(t, 0, 1) * L.total; let i = 1; while (i < L.cum.length - 1 && L.cum[i] < d) i++;
    const f = (d - L.cum[i - 1]) / ((L.cum[i] - L.cum[i - 1]) || 1), a = pts[i - 1], b = pts[i];
    const dx = b[0] - a[0], dy = b[1] - a[1], dl = Math.hypot(dx, dy) || 1;
    return { x: a[0] + dx * f, y: a[1] + dy * f, nx: -dy / dl, ny: dx / dl };
  };
  const sub = (t0, t1) => { const o = []; for (let k = 0; k <= 16; k++) { const p = at(t0 + (t1 - t0) * k / 16); o.push([p.x, p.y]); } return o; };
  const peaks = L.peaks.map(t => { const p = at(t); return [p.x, p.y]; });
  return (_geo[c.id] = { W, H, pts, peaks, closed: false, at, sub, total, mPerPx: 111320 / s });
}

const pathD = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
const lbl = (x, y, text, o = {}) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${o.a || 'middle'}" font-size="${o.s || 10}" font-weight="${o.w || 600}" fill="var(--map-label)" stroke="var(--map-case)" stroke-width="3" paint-order="stroke" stroke-linejoin="round">${esc(text)}</text>`;
const peakName = (c, i) => { const mt = MOUNTAIN[c.m]; return c.shape === 'traverse' ? (i === 0 ? '아차산 296m' : '용마산 348m') : (c.top >= mt.height - 5 ? `${mt.peak} ${mt.height}m` : `${c.top}m 지점`); };
const reportGroups = list => { const by = {}; (list || []).forEach(rp => { const k = Math.round(clamp(rp.t, 0.05, 0.95) * 20); by[k] = (by[k] || 0) + 1; }); return Object.entries(by).map(([k, n]) => [Number(k) / 20, n]); };

/* 코스 지도. opts: mini(목록 썸네일), reports(배열), meet(집결 장소 이름), key(화면을 다시 그려도 같은 지도를 이어 쓰는 이름)
   큰 지도는 먼저 대체 그림을 보여 주고, 화면에 붙은 뒤 mountMaps()가 OpenStreetMap 실제 지도로 바꿈 */
function courseMap(c, opts = {}) {
  if (!c.path) return '';   // 경로 데이터(trails.js)가 없으면 지도 없이
  const g = geom(c), mini = !!opts.mini;
  let top = '';
  let s = `<svg class="map-svg" viewBox="0 0 ${g.W} ${g.H}" role="img" aria-label="${esc(c.name)} 코스 지도"><rect width="${g.W}" height="${g.H}" fill="var(--map-bg)"/>`;
  s += `<path d="${pathD(g.pts)}" fill="none" stroke="var(--map-case)" stroke-width="${mini ? 12 : 7}" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += `<path d="${pathD(g.pts)}" fill="none" stroke="var(--map-trail)" stroke-width="${mini ? 5.5 : 3}" stroke-linecap="round" stroke-linejoin="round"${c.shape === 'walk' ? ' stroke-dasharray="7 5"' : ''}/>`;
  for (const [t0, t1] of c.danger) s += `<path class="seg-danger" d="${pathD(g.sub(t0, t1))}" fill="none" stroke="var(--poi-danger)" stroke-width="${mini ? 5.5 : 4}" stroke-linecap="round" stroke-dasharray="2 4"/>`;
  g.peaks.forEach((p, i) => {
    const [x, y] = p;
    s += mini ? `<path d="M${x} ${y - 17}l12 18h-24z" fill="var(--map-trail)" stroke="var(--map-case)" stroke-width="3" stroke-linejoin="round"/>`
      : `<path d="M${x} ${y - 9}l7 11h-14z" fill="var(--map-trail)" stroke="var(--map-case)" stroke-width="1.5" stroke-linejoin="round"/>`;
    if (!mini) {
      const name = peakName(c, i), half = name.length * 4.6;
      top += x + half > g.W - 4 ? lbl(g.W - 4, y - 14, name, { s: 10, w: 700, a: 'end' }) : lbl(Math.max(half + 4, x), y - 14, name, { s: 10, w: 700 });
    }
  });
  /* 마커 배치: 시설·위험 표시는 등산로 아래쪽, 제보 핀은 위쪽. 서로 겹치면 바깥으로 밀어냄 */
  const st = g.at(0), en = g.at(1), loop = c.from === c.to, twoEnds = !loop && c.shape !== 'up';
  const placed = [[st.x, st.y, 10]];
  if (twoEnds) placed.push([en.x, en.y, 10]);
  g.peaks.forEach(([x, y]) => placed.push([x, y - 3, 10]));
  const place = (t, r = 8) => {
    const q = g.at(clamp(t, 0.03, 0.97)), down = q.ny >= 0 ? 1 : -1;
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
  const mark = (q, t) => `<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${mini ? 11 : 9}" fill="var(--map-trail)" stroke="var(--map-case)" stroke-width="${mini ? 3.5 : 2}"/>${mini ? '' : `<text x="${q.x.toFixed(1)}" y="${(q.y + 3.5).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="800" fill="var(--map-case)">${t}</text>`}`;
  if (loop) s += mark(st, '출');
  else { s += mark(st, '들'); if (twoEnds) s += mark(en, '날'); }
  if (!mini && opts.meet) s += `<g><rect x="38" y="10" width="${Math.min(260, 40 + opts.meet.length * 9.6).toFixed(0)}" height="22" rx="11" fill="var(--pin)" stroke="var(--pin-fg)" stroke-width="1"/><text x="50" y="25" font-size="10" font-weight="700" fill="var(--pin-fg)">집결 · ${esc(opts.meet)}</text></g>`;
  const groups = reportGroups(opts.reports);
  groups.forEach(([t, n]) => {
    const q = g.at(t), x = q.x, y = q.y - 4;
    s += `<g class="rpin"><path d="M${x.toFixed(1)} ${y.toFixed(1)}c-5-7-9-10-9-15a9 9 0 1 1 18 0c0 5-4 8-9 15z" fill="var(--pin)" stroke="var(--pin-fg)" stroke-width="1.4"/><text x="${x.toFixed(1)}" y="${(y - 12).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="800" fill="var(--pin-fg)">${n}</text></g>`;
  });
  s += top;
  if (!mini) {
    const nice = [100, 200, 250, 500, 1000, 2000].find(m => m / g.mPerPx >= 45) || 2000, px = nice / g.mPerPx;
    s += `<g transform="translate(20 21)"><circle r="12" fill="var(--map-case)" fill-opacity=".85"/><path d="M0 -8l4 9-4-2.5-4 2.5z" fill="var(--map-label)"/><text y="9" text-anchor="middle" font-size="6.5" font-weight="800" fill="var(--map-label)">N</text></g>`;
    s += `<g transform="translate(${(g.W - 14 - px).toFixed(1)} ${g.H - 14})"><path d="M0 0h${px.toFixed(1)}" stroke="var(--map-label)" stroke-width="1.5"/><path d="M0 -3v6M${px.toFixed(1)} -3v6" stroke="var(--map-label)" stroke-width="1.2"/><text x="${(px / 2).toFixed(1)}" y="-6" text-anchor="middle" font-size="8.5" font-weight="700" fill="var(--map-label)" stroke="var(--map-case)" stroke-width="2.5" paint-order="stroke">${nice >= 1000 ? `${nice / 1000}km` : `${nice}m`}</text></g>`;
  }
  s += '</svg>';
  if (mini) return s;
  return `<div class="lmap" data-key="${esc(opts.key || c.id)}" data-course="${c.id}" data-meet="${esc(opts.meet || '')}" data-reports="${esc(JSON.stringify(groups))}">${s}</div>`;
}

/* ---------- 실제 지도 (Leaflet + OpenStreetMap · 키 없이 동작) ----------
   불러오지 못하면(오프라인 등) 대체 그림이 그대로 남음 */
const LEAFLET = {
  js: ['https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js', 'sha512-puJW3E/qXDqYp9IfhAI54BJEaWIfloJ7JWs7OeD5i6ruC9JZL1gERT1wjtwXFlh7CjE7ZJ+/vcRZRkIYIb6p4g=='],
  css: ['https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css', 'sha512-h9FcoyWjHcOcmEVkxOfTLnmZFWIH0iZhZT1H2TbOq55xssQGEJHEaIm+PgoUaZbRvQTNTluNOEfb1ZRy6D3BOw==']
};
let _leaflet = null;
function loadLeaflet() {
  if (window.L && window.L.map) return Promise.resolve(true);
  if (_leaflet) return _leaflet;
  _leaflet = new Promise(res => {
    const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: LEAFLET.css[0], integrity: LEAFLET.css[1], crossOrigin: 'anonymous' });
    const js = Object.assign(document.createElement('script'), { src: LEAFLET.js[0], integrity: LEAFLET.js[1], crossOrigin: 'anonymous' });
    js.onload = () => res(true);
    js.onerror = () => { _leaflet = null; res(false); };
    document.head.append(css, js);
  });
  return _leaflet;
}

const LIVE_MAPS = new Map();   // key → { el, map, course, sig, layer, meet }
const mapSig = ds => `${ds.meet}|${ds.reports}`;
/* 화면을 그린 뒤 호출: 같은 지도는 그대로 옮겨 붙여서 확대·이동 상태를 유지하고, 새 지도만 만듦 */
function mountMaps() {
  const els = $$('.lmap'), keep = new Set();
  for (const el of els) {
    const prev = LIVE_MAPS.get(el.dataset.key);
    if (!prev || prev.course !== el.dataset.course || keep.has(el.dataset.key)) continue;
    el.replaceWith(prev.el); keep.add(el.dataset.key);
    if (prev.sig !== mapSig(el.dataset)) mapOverlays(prev, el.dataset);
    prev.map.invalidateSize();
  }
  for (const [k, v] of LIVE_MAPS) if (!keep.has(k)) { if (v.ro) v.ro.disconnect(); v.map.remove(); LIVE_MAPS.delete(k); }
  const fresh = els.filter(el => !keep.has(el.dataset.key));
  if (fresh.length) loadLeaflet().then(ok => { if (ok) fresh.forEach(el => { if (el.isConnected && !LIVE_MAPS.has(el.dataset.key)) liveMap(el); }); });
}

const lmIcon = (cls, html, size = 22) => L.divIcon({ className: `lm-icon ${cls}`, html, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
function liveMap(el) {
  const c = COURSE[el.dataset.course]; if (!c || !c.path) return;
  const ds = { ...el.dataset };
  el.innerHTML = ''; el.classList.add('is-live');
  const map = L.map(el, { scrollWheelZoom: false, dragging: !L.Browser.mobile, zoomSnap: 0.5, zoomControl: false });
  map.attributionControl.setPrefix(false);
  const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' });
  const topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17, subdomains: 'abc', attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · SRTM | © <a href="https://opentopomap.org" target="_blank" rel="noopener">OpenTopoMap</a> (CC-BY-SA)' });
  osm.addTo(map);
  L.control.zoom({ position: 'topleft', zoomInTitle: '확대', zoomOutTitle: '축소' }).addTo(map);
  L.control.layers({ '기본 지도': osm, '지형도': topo }, null, { position: 'topright' }).addTo(map);
  L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);

  const ll = c.path.map(p => [p[0], p[1]]), line = trailLine(c);
  L.polyline(ll, { className: 'lm-case', weight: 8, interactive: false }).addTo(map);
  L.polyline(ll, { className: `lm-trail${c.shape === 'walk' ? ' is-walk' : ''}`, weight: 4, interactive: false }).addTo(map);
  c.danger.forEach(([t0, t1, name]) => L.polyline(line.sub(t0, t1), { className: 'lm-danger', weight: 5 }).bindTooltip(esc(name), { sticky: true }).addTo(map));
  c.pois.forEach(p => L.marker(line.at(p.t), { icon: lmIcon(`lm-poi g-${p.type}`, POI_GLYPH[p.type]), keyboard: false, title: p.label })
    .bindPopup(`<b>${esc(p.label)}</b><br>${POI_NAME[p.type]} · ${(p.t * c.dist).toFixed(1)}km`).addTo(map));
  line.peaks.forEach((t, i) => L.marker(line.at(t), { icon: lmIcon('lm-peak', '', 18), keyboard: false, interactive: false })
    .bindTooltip(esc(peakName(c, i)), { permanent: true, direction: 'top', offset: [0, -8], className: 'lm-label' }).addTo(map));
  const loop = c.from === c.to;
  L.marker(ll[0], { icon: lmIcon('lm-end', loop ? '출' : '들', 24), keyboard: false }).bindPopup(`<b>${loop ? '출발·도착' : '들머리'}</b><br>${esc(c.from)}`).addTo(map);
  if (!loop && c.shape !== 'up') L.marker(ll[ll.length - 1], { icon: lmIcon('lm-end', '날', 24), keyboard: false }).bindPopup(`<b>날머리</b><br>${esc(c.to)}`).addTo(map);   // 정상 코스는 봉우리 표시가 도착점

  const v = { el, map, course: c.id, sig: '', layer: L.layerGroup().addTo(map), meet: null, touched: false, fitting: false };
  mapOverlays(v, ds);
  /* 코스 전체가 보이게 맞춤 (좌우는 정상 이름표가 잘리지 않게 넉넉히).
     지도 크기가 바뀌면(화면 회전·창 크기) 사용자가 아직 움직이지 않았을 때만 다시 맞춤 */
  const fit = () => { v.fitting = true; map.fitBounds(L.latLngBounds(ll), { padding: [56, 34], animate: false }); v.fitting = false; };
  map.on('dragstart', () => { v.touched = true; });
  map.on('zoomstart', () => { if (!v.fitting) v.touched = true; });
  map.on('resize', () => { if (!v.touched) fit(); });
  if (window.ResizeObserver) { v.ro = new ResizeObserver(() => map.invalidateSize()); v.ro.observe(el); }
  fit();
  LIVE_MAPS.set(ds.key, v);
}
/* 바뀔 수 있는 표시(집결 장소·최근 제보)만 다시 그림 */
function mapOverlays(v, ds) {
  const c = COURSE[v.course], line = trailLine(c);
  v.layer.clearLayers();
  JSON.parse(ds.reports || '[]').forEach(([t, n]) => L.marker(line.at(t), { icon: L.divIcon({ className: 'lm-icon lm-rpin', html: `<span><b>${n}</b></span>`, iconSize: [24, 30], iconAnchor: [12, 30] }), keyboard: false })
    .bindPopup(`최근 6시간 제보 <b>${n}건</b>`).addTo(v.layer));
  if (v.meet) { v.meet.remove(); v.meet = null; }
  if (ds.meet) {
    const Meet = L.Control.extend({ onAdd: () => Object.assign(L.DomUtil.create('div', 'lm-meet'), { textContent: `집결 · ${ds.meet}` }) });
    v.meet = new Meet({ position: 'bottomright' }).addTo(v.map);
  }
  v.sig = mapSig(ds);
}

/* 고도 프로필 — 실제 경로의 고도(m)를 거리(km)에 따라 고르게 뽑음 */
function elevSeries(c, n = 48) {
  if (!c.path) return [{ km: 0, e: c.base }, { km: c.dist, e: c.top }];
  const L = trailLine(c), out = [];
  for (let i = 0; i <= n; i++) out.push({ km: c.dist * i / n, e: Math.round(L.at(i / n)[2]) });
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
