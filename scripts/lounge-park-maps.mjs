// The locator maps of the national-park trip (2026-12-02, by the owner: as the Japanese trip has, a map and what the region is like).
// Draws one SVG per region tab into public/lounge/class/parks/ and writes src/lib/loungeParkMapData.ts (where each panel sits, for the
// dots). Natural Earth 1:50m (public domain): countries, and the states and provinces of the two North American regions.
//   node scripts/lounge-park-maps.mjs [directory holding the Natural Earth geojson files; downloaded there when missing]
// A panel is a box of the earth drawn at its own scale: x = (lon - west) * cos(lat0) * s, y = (north - lat) * s. A region with parks far
// apart (Alaska and Hawaii, the Andes) has several panels side by side, each with its title.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = process.argv[2] ?? path.join(os.tmpdir(), 'natural-earth');
const base = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/';
const files = { countries: 'ne_50m_admin_0_countries.geojson', states: 'ne_50m_admin_1_states_provinces_lines.geojson' };
fs.mkdirSync(dir, { recursive: true });
for (const name of Object.values(files)) {
  const file = path.join(dir, name);
  if (!fs.existsSync(file)) fs.writeFileSync(file, Buffer.from(await (await fetch(base + name)).arrayBuffer()));
}
const countries = JSON.parse(fs.readFileSync(path.join(dir, files.countries), 'utf8')).features;
const stateLines = JSON.parse(fs.readFileSync(path.join(dir, files.states), 'utf8')).features;

const sea = '#1b2a38', land = '#3a4a58', landLine = '#52657a', host = '#e8dcc6', hostLine = '#f6efe2', stateLine = '#9c8f78';
const labelFill = { host: '#6b5d45', land: '#c3d0dc', sea: '#6f88a1' };
// A halo in the colour under the text, so a name that crosses a border still reads.
const labelHalo = { host: host, land: land, sea: '' };

// geo: [west, east, north, south]; at: where the panel sits in the SVG; s: pixels per degree of latitude.
const regions = [
  { city: '미국 서부', file: 'west', states: true, hosts: ['United States of America'], panels: [
    { geo: [-124.8, -106.5, 42.8, 32.4], s: 17, at: [0, 0], labels: [['캘리포니아', 35.6, -119.3, 'host'], ['네바다', 38.9, -117.4, 'host'], ['유타', 40.6, -111.9, 'host'], ['애리조나', 34.2, -112.6, 'host'], ['뉴멕시코', 32.9, -108.6, 'host'], ['태평양', 34.0, -124.4, 'sea', 'start']] },
  ] },
  { city: '알래스카·하와이', file: 'alaska-hawaii', hosts: ['United States of America'], panels: [
    { title: '알래스카', geo: [-170, -136, 71.8, 54.5], s: 13, at: [0, 0], labels: [['캐나다', 63.5, -138.3, 'land', 'middle'], ['태평양', 56.5, -167.0, 'sea', 'start']] },
    { title: '하와이', geo: [-160.6, -154.6, 22.4, 18.6], s: 26, at: ['after', 0], labels: [['빅아일랜드', 19.9, -156.4, 'sea', 'end'], ['태평양', 18.9, -159.4, 'sea', 'start']] },
  ] },
  { city: '로키 산맥', file: 'rockies', states: true, hosts: ['United States of America', 'Canada'], panels: [
    { geo: [-121.5, -103.0, 54.5, 38.8], s: 15, at: [0, 0], labels: [['브리티시컬럼비아', 49.8, -121.2, 'host', 'start'], ['앨버타', 53.0, -111.3, 'host'], ['몬태나', 46.9, -110.2, 'host'], ['아이다호', 45.3, -115.2, 'host'], ['와이오밍', 42.6, -107.6, 'host'], ['콜로라도', 38.95, -105.0, 'host'], ['유타', 40.0, -111.8, 'host']] },
  ] },
  { city: '안데스 산맥', file: 'andes', hosts: ['Chile', 'Argentina', 'Peru'], panels: [
    { title: '파타고니아', geo: [-77, -67, -47.5, -55.8], s: 16, at: [0, 18], labels: [['아르헨티나', -48.9, -68.3, 'host', 'end'], ['태평양', -54.5, -76.4, 'sea', 'start']] },
    { title: '아콩카과', geo: [-73, -66, -29.5, -36], s: 16, at: ['after', 18], labels: [['아르헨티나', -35.0, -67.7, 'host']] },
    { title: '페루', geo: [-82, -70, -6, -17], s: 11, at: ['after', 18], labels: [['페루', -7.3, -76.2, 'host'], ['볼리비아', -16.2, -70.4, 'land', 'end'], ['브라질', -8.6, -70.4, 'land', 'end'], ['태평양', -13.6, -81.8, 'sea', 'start']] },
  ] },
  { city: '동유럽', file: 'eastern-europe', hosts: ['Croatia', 'Poland', 'Slovakia', 'Belarus', 'Montenegro'], panels: [
    { geo: [11.5, 31.5, 54.4, 41.8], s: 17, at: [0, 0], labels: [['폴란드', 52.0, 18.2, 'host'], ['슬로바키아', 47.9, 18.4, 'host'], ['벨라루스', 53.4, 27.3, 'host'], ['크로아티아', 45.7, 16.9, 'host'], ['몬테네그로', 43.15, 19.75, 'land', 'start'], ['우크라이나', 49.6, 28.0, 'land'], ['헝가리', 47.1, 19.8, 'land'], ['루마니아', 46.0, 25.0, 'land'], ['세르비아', 44.1, 21.0, 'land'], ['아드리아해', 42.8, 14.4, 'sea', 'middle']] },
  ] },
  { city: '러시아', file: 'russia', hosts: ['Russia'], panels: [
    { geo: [27, 176, 72, 40], s: 3.8, at: [0, 0], labels: [['러시아', 62.5, 100, 'host'], ['카자흐스탄', 48.2, 66, 'land'], ['몽골', 46.3, 103, 'land'], ['모스크바', 55.75, 37.6, 'host', 'city'], ['블라디보스토크', 43.1, 131.9, 'land', 'city']] },
  ] },
];

const cell = (n) => Number(n.toFixed(1));
// Clips a ring to a box (Sutherland-Hodgman); the box is a little larger than the panel, the panel's clip path does the rest.
function clipRing(points, [x0, y0, x1, y1]) {
  const edges = [
    [p => p[0] >= x0, (a, b) => [x0, a[1] + (b[1] - a[1]) * (x0 - a[0]) / (b[0] - a[0])]],
    [p => p[0] <= x1, (a, b) => [x1, a[1] + (b[1] - a[1]) * (x1 - a[0]) / (b[0] - a[0])]],
    [p => p[1] >= y0, (a, b) => [a[0] + (b[0] - a[0]) * (y0 - a[1]) / (b[1] - a[1]), y0]],
    [p => p[1] <= y1, (a, b) => [a[0] + (b[0] - a[0]) * (y1 - a[1]) / (b[1] - a[1]), y1]],
  ];
  let out = points;
  for (const [inside, cross] of edges) {
    const input = out; out = [];
    for (let i = 0; i < input.length; i++) {
      const cur = input[i], prev = input[(i + input.length - 1) % input.length];
      if (inside(cur)) { if (!inside(prev)) out.push(cross(prev, cur)); out.push(cur); } else if (inside(prev)) out.push(cross(prev, cur));
    }
    if (!out.length) return [];
  }
  return out;
}
const thin = (points, gap = 0.4) => points.filter((p, i) => i === 0 || Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) >= gap);
const ringsOf = (geometry) => geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : [];

function drawPanel(panel, region, left) {
  const [west, east, north, south] = panel.geo, lat0 = (north + south) / 2, k = Math.cos(lat0 * Math.PI / 180), s = panel.s;
  const w = (east - west) * k * s, h = (north - south) * s, ox = panel.at[0] === 'after' ? left + 12 : panel.at[0], oy = panel.at[1];
  const proj = ([lon, lat]) => [ox + (lon - west) * k * s, oy + (north - lat) * s];
  const box = [ox - 3, oy - 3, ox + w + 3, oy + h + 3];
  const id = `${region.file}-${Math.round(ox)}`;
  let svg = `<clipPath id="c-${id}"><rect x="${cell(ox)}" y="${cell(oy)}" width="${cell(w)}" height="${cell(h)}" rx="4"/></clipPath><g clip-path="url(#c-${id})"><rect x="${cell(ox)}" y="${cell(oy)}" width="${cell(w)}" height="${cell(h)}" fill="${sea}"/>`;
  const margin = 4, near = (lon, lat) => lon > west - margin && lon < east + margin && lat > south - margin && lat < north + margin;
  // The countries, the ones with parks in the sand colour (as Japan is on its map).
  for (const feature of countries) {
    const name = feature.properties.ADMIN, fill = region.hosts.includes(name) ? host : land, line = fill === host ? hostLine : landLine;
    let d = '';
    for (const polygon of ringsOf(feature.geometry)) {
      for (const ring of polygon) {
        if (!ring.some(([lon, lat]) => near(lon, lat))) continue;
        const clipped = thin(clipRing(ring.map(proj), box));
        if (clipped.length >= 3) d += `M${clipped.map(([x, y]) => `${cell(x)},${cell(y)}`).join('L')}Z`;
      }
    }
    if (d) svg += `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="0.6" fill-rule="evenodd"/>`;
  }
  if (region.states) {
    let d = '';
    for (const feature of stateLines) {
      const lines = feature.geometry.type === 'LineString' ? [feature.geometry.coordinates] : feature.geometry.type === 'MultiLineString' ? feature.geometry.coordinates : [];
      for (const line of lines) {
        if (!line.some(([lon, lat]) => near(lon, lat))) continue;
        const points = thin(line.map(proj));
        if (points.length >= 2) d += `M${points.map(([x, y]) => `${cell(x)},${cell(y)}`).join('L')}`;
      }
    }
    if (d) svg += `<path d="${d}" fill="none" stroke="${stateLine}" stroke-width="0.5" opacity="0.7"/>`;
  }
  for (const [text, lat, lon, kind, anchor = 'middle'] of panel.labels ?? []) {
    const [x, y] = proj([lon, lat]);
    if (anchor === 'city') svg += `<circle cx="${cell(x)}" cy="${cell(y)}" r="1.8" fill="${labelFill[kind]}"/>`;
    svg += `<text x="${cell(anchor === 'city' ? x + 4 : x)}" y="${cell(anchor === 'city' ? y + 3 : y)}" text-anchor="${anchor === 'city' ? 'start' : anchor}" font-size="${kind === 'sea' ? 8 : 9}" fill="${labelFill[kind]}" font-family="sans-serif"${kind === 'sea' ? ' font-style="italic"' : ` stroke="${labelHalo[kind]}" stroke-width="2.4" stroke-linejoin="round" paint-order="stroke"`}>${text}</text>`;
  }
  svg += '</g>';
  svg += `<rect x="${cell(ox)}" y="${cell(oy)}" width="${cell(w)}" height="${cell(h)}" rx="4" fill="none" stroke="${landLine}" stroke-width="0.8"/>`;
  if (panel.title) svg += `<text x="${cell(ox + 2)}" y="${cell(oy - 5)}" font-size="10" font-weight="700" fill="#d9d2c5" font-family="sans-serif">${panel.title}</text>`;
  return { svg, meta: { west, east, north, south, x: cell(ox), y: cell(oy), w: cell(w), h: cell(h) } };
}

const outDir = path.join(root, 'public/lounge/class/parks');
const data = {};
for (const region of regions) {
  const drawn = []; for (const panel of region.panels) drawn.push(drawPanel(panel, region, drawn.length ? drawn[drawn.length - 1].meta.x + drawn[drawn.length - 1].meta.w : 0));
  const width = cell(Math.max(...drawn.map(d => d.meta.x + d.meta.w)) + 1), height = cell(Math.max(...drawn.map(d => d.meta.y + d.meta.h)) + 1);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">\n<!-- ${region.city}: Natural Earth 1:50m (public domain), made by scripts/lounge-park-maps.mjs -->\n<rect width="100%" height="100%" fill="${sea}" opacity="0"/>${drawn.map(d => d.svg).join('')}\n</svg>\n`;
  fs.writeFileSync(path.join(outDir, `map-${region.file}.svg`), svg);
  data[region.city] = { src: `/lounge/class/parks/map-${region.file}.svg`, width, height, panels: drawn.map(d => d.meta) };
  console.log(region.city, `${width}x${height}`, `${(svg.length / 1024).toFixed(1)} KB`);
}
const ts = `// Generated by scripts/lounge-park-maps.mjs (2026-12-02): where each panel of a region's locator map sits. Do not edit by hand.
export type LoungeParkMapPanel = { west: number; east: number; north: number; south: number; x: number; y: number; w: number; h: number };
export type LoungeParkMapDef = { src: string; width: number; height: number; panels: readonly LoungeParkMapPanel[] };
export const loungeParkMapDefs: Readonly<Record<string, LoungeParkMapDef>> = ${JSON.stringify(data, null, 2)};
`;
fs.writeFileSync(path.join(root, 'src/lib/loungeParkMapData.ts'), ts);
console.log('wrote src/lib/loungeParkMapData.ts');
