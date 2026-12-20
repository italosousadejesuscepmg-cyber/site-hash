// O "clipe 2" do palco com os copões da Hash no lugar das latas da Akari.
// Gera os mesmos arquivos que arquivos/fonte/sabores.sh gerava do vídeo, com os mesmos tamanhos e nomes,
// então motion/filme.js e motion/palco.js continuam iguais:
//   public/frames/sabores/0001–0143.webp (1600 × 900) + manifest.json
//   public/frames/sabores-celular/0001–0072.webp (recorte quadrado x 420–1500, 864 px) + manifest.json
//   public/img/hero.jpg (1º quadro) e hero-celular.jpg (recorte 720 × 1080, x 600–1320)
//   public/img/sabores.jpg e sabores-celular.jpg (último quadro, para movimento reduzido)
// Roteiro (o mesmo do clipe original): o copão do meio parado; a câmera recua; duas gotas caem dos lados, abrem coroas,
// a água sobe em espiral e, dentro dela, os copões se formam de baixo para cima; os três param em linha.
// Medidas (quadro 1920 × 1080): hero = copão de 680 px de altura com a base em y 865; final = copões de 480 px com as
// bases em y 760 e os centros em 960 − 360, 960 e 960 + 360. Mudou aqui, mude --x/--lata/--centro no CSS e no HTML.
// Rodar: npm run filme
import sharp from 'sharp';
import { mkdirSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ID = 'D:/site hash/intentidade visual/';
const PUB = resolve(RAIZ, 'public');
const W = 1920, H = 1080, TOTAL = 143;

const HERO_ALT = 680, HERO_BASE = 865;   // o copão do hero
const ALT = 480, BASE = 760, PASSO = 360; // os três copões no fim
const Z0 = HERO_ALT / ALT;                // zoom da câmera no 1º quadro

const COPOS = [
  { id: 'laranja', arq: 'Copo de Laranja com Gelo e Condensação.png', x: 960 - PASSO, cor: '#ffb054', nasce: [0.06, 0.92] },
  { id: 'melancia', arq: 'Copo de Melancia com Gelo e Condensação.png', x: 960, cor: '#ff6b5e', nasce: null },
  { id: 'maca-verde', arq: 'Copo de Refrigerante Verde Borbulhante.png', x: 960 + PASSO, cor: '#8dff7a', nasce: [0.12, 0.98] },
];

const limita = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const faixa = (t, a, b) => limita((t - a) / (b - a));
const suave = (x) => x * x * (3 - 2 * x);
const saida = (x) => 1 - (1 - x) ** 3;
const semente = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// caixa do vidro na foto (alfa cheio): mede uma vez
async function caixa(arq) {
  const { data, info } = await sharp(ID + arq).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const i = (y * info.width + x) * 4;
    if (data[i + 3] > 245 && data[i] + data[i + 1] + data[i + 2] > 330) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  return { x0, x1, y0, y1 };
}
for (const c of COPOS) {
  c.cx = await caixa(c.arq);
  c.original = await sharp(ID + c.arq).ensureAlpha().png().toBuffer();
}

// o copo na tela: altura do vidro, base e centro; "revela" (0–1) mostra de baixo para cima com borda macia
async function copoNaTela(c, alt, cx, base, revela = 1) {
  const k = alt / (c.cx.y1 - c.cx.y0);
  const w = Math.max(2, Math.round(1024 * k)), h = Math.max(2, Math.round(1536 * k));
  const { data, info } = await sharp(c.original).resize(w, h).raw().toBuffer({ resolveWithObject: true });
  const baseImg = c.cx.y1 * k;                     // a base do vidro dentro da imagem
  const corte = baseImg - revela * (baseImg + 10); // linha que sobe (acima dela, ainda é água)
  const macio = 28;
  const refl = Buffer.from(data);                  // reflexo: a mesma imagem de cabeça para baixo, sumindo
  for (let y = 0; y < info.height; y++) {
    const a = revela >= 1 ? 1 : limita((y - corte) / macio);
    for (let x = 0; x < info.width; x++) data[(y * info.width + x) * 4 + 3] *= a;
  }
  // reflexo: espelha a parte revelada pela base, com 30% de força e sumindo em 200 px
  for (let y = 0; y < info.height; y++) {
    const src = Math.round(2 * baseImg - y);       // linha que se reflete aqui
    for (let x = 0; x < info.width; x++) {
      const o = (y * info.width + x) * 4;
      if (src < 0 || src >= info.height || y < baseImg) { refl[o + 3] = 0; continue; }
      const s = (src * info.width + x) * 4;
      const f = Math.max(0, 1 - (y - baseImg) / (200 * (alt / ALT))) ** 1.6 * 0.3;
      refl[o] = data[s]; refl[o + 1] = data[s + 1]; refl[o + 2] = data[s + 2]; refl[o + 3] = data[s + 3] * f;
    }
  }
  const left = Math.round(cx - ((c.cx.x0 + c.cx.x1) / 2) * k), top = Math.round(base - baseImg);
  return [
    { input: await sharp(refl, { raw: info }).png().toBuffer(), left, top },
    { input: await sharp(data, { raw: info }).png().toBuffer(), left, top },
  ];
}

// o sharp não aceita camada fora da tela: recorta cada uma na área visível
async function compor(camadas) {
  const ok = [];
  for (const c of camadas) {
    const m = await sharp(c.input).metadata();
    const x0 = Math.max(0, c.left), y0 = Math.max(0, c.top);
    const x1 = Math.min(W, c.left + m.width), y1 = Math.min(H, c.top + m.height);
    if (x1 <= x0 || y1 <= y0) continue;
    ok.push({ input: await sharp(c.input).extract({ left: x0 - c.left, top: y0 - c.top, width: x1 - x0, height: y1 - y0 }).png().toBuffer(), left: x0, top: y0 });
  }
  return sharp({ create: { width: W, height: H, channels: 3, background: '#000' } }).composite(ok);
}

// água desenhada (SVG): gotas, coroas, ondas, espirais e a linha onde o copo se forma
function agua(p, cam) {
  let s = '';
  const tela = (wx, wy) => [960 + cam.z * (wx - 960), cam.b + cam.z * (wy - BASE)];
  // gotinhas soltas no ar (o "anel de gotas" do comercial), andando devagar
  for (let i = 0; i < 46; i++) {
    const wx = 960 + (semente(i) - 0.5) * 1500, wy = 120 + semente(i + 50) * 640 - p * 30 * semente(i + 9);
    const [x, y] = tela(wx, wy);
    const r = (1.2 + semente(i + 7) * 2.6) * cam.z;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="url(#gota)" opacity="${(0.35 + semente(i + 3) * 0.5).toFixed(2)}"/>`;
  }
  for (const [n, c] of COPOS.entries()) {
    if (!c.nasce) continue;
    const t = faixa(p, c.nasce[0], c.nasce[1]);
    const meia = (c.cx.x1 - c.cx.x0) / (c.cx.y1 - c.cx.y0) * ALT / 2;
    const [bx, by] = tela(c.x, BASE);
    // 1. a gota cai
    const tq = faixa(t, 0, 0.16);
    if (t > 0 && t < 0.16) {
      const y = -60 + (by - 6 + 60) * tq * tq, r = 9 * cam.z;
      s += `<g transform="translate(${bx.toFixed(1)},${y.toFixed(1)})"><ellipse rx="${(r * 2.6).toFixed(1)}" ry="${(r * 2.6).toFixed(1)}" fill="#fff" opacity=".12" filter="url(#borra)"/><path d="M0,${-r * 2.4} C${r * .7},${-r} ${r},${-r * .2} ${r},${r * .35} A${r},${r} 0 1 1 ${-r},${r * .35} C${-r},${-r * .2} ${-r * .7},${-r} 0,${-r * 2.4} Z" fill="url(#gotaG)"/></g>`;
    }
    // 2. a coroa: gotinhas sobem e caem em volta do impacto
    const tc = faixa(t, 0.16, 0.34);
    if (tc > 0 && tc < 1) for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, d = (60 + semente(i + n * 20) * 70) * cam.z * tc;
      const h = (60 + semente(i * 3 + n) * 110) * cam.z * 4 * tc * (1 - tc) * (0.55 + 0.45 * Math.abs(Math.sin(a)));
      s += `<circle cx="${(bx + Math.cos(a) * d).toFixed(1)}" cy="${(by - h + Math.sin(a) * d * 0.18).toFixed(1)}" r="${((2 + semente(i + 5) * 3.5) * cam.z).toFixed(2)}" fill="url(#gota)" opacity="${(1 - tc * 0.7).toFixed(2)}"/>`;
    }
    // 3. ondas na água preta
    for (let i = 0; i < 3; i++) {
      const to = faixa(t, 0.16 + i * 0.06, 0.7 + i * 0.06);
      if (to <= 0 || to >= 1) continue;
      const rx = saida(to) * (220 + i * 90) * cam.z, ry = rx * 0.13;
      s += `<ellipse cx="${bx.toFixed(1)}" cy="${(by + 4).toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="none" stroke="#fff" stroke-width="${(1.6 * cam.z).toFixed(2)}" opacity="${(0.55 * (1 - to)).toFixed(2)}"/>`;
    }
    // 4. a espiral de água sobe em volta de onde o copo vai nascer, e some enquanto ele se forma
    const te = faixa(t, 0.26, 0.6), some = 1 - faixa(t, 0.62, 0.88);
    if (te > 0 && some > 0) {
      const alto = ALT * 1.08 * suave(te), pts = [];
      for (let i = 0; i <= 120; i++) {
        const f = i / 120, hy = f * alto;
        const r = meia * (1.18 - 0.25 * (1 - hy / (ALT * 1.1)));
        const ang = f * Math.PI * 2 * 3.2 + t * 6 + n;
        const [x, y] = tela(c.x + Math.sin(ang) * r, BASE - hy + Math.cos(ang) * r * 0.16);
        pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      }
      const larg = 16 * cam.z;
      s += `<polyline points="${pts.join(' ')}" fill="none" stroke="#e9f4ff" stroke-width="${larg.toFixed(1)}" stroke-linecap="round" opacity="${(0.22 * some).toFixed(2)}" filter="url(#borra)"/>`;
      s += `<polyline points="${pts.join(' ')}" fill="none" stroke="#fff" stroke-width="${(2.2 * cam.z).toFixed(2)}" stroke-linecap="round" opacity="${(0.75 * some).toFixed(2)}"/>`;
      s += `<polyline points="${pts.join(' ')}" fill="none" stroke="${c.cor}" stroke-width="${(5 * cam.z).toFixed(2)}" stroke-linecap="round" opacity="${(0.25 * some).toFixed(2)}" filter="url(#borra)"/>`;
    }
    // 5. a linha de água onde o copo está se formando
    const tf = revela(t);
    if (tf > 0.02 && tf < 0.98) {
      const [, ly] = tela(c.x, BASE - tf * (ALT + 10));
      const lw = meia * (0.82 + 0.18 * tf) * cam.z;
      s += `<ellipse cx="${bx.toFixed(1)}" cy="${ly.toFixed(1)}" rx="${lw.toFixed(1)}" ry="${(7 * cam.z).toFixed(1)}" fill="none" stroke="#fff" stroke-width="${(2.4 * cam.z).toFixed(2)}" opacity=".7"/>`;
      s += `<ellipse cx="${bx.toFixed(1)}" cy="${ly.toFixed(1)}" rx="${(lw * 1.1).toFixed(1)}" ry="${(14 * cam.z).toFixed(1)}" fill="${c.cor}" opacity=".28" filter="url(#borra)"/>`;
    }
  }
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>
    <radialGradient id="gota" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#dfe9ef" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity=".15"/></radialGradient>
    <linearGradient id="gotaG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#cfe3ee" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity=".9"/></linearGradient>
    <filter id="borra" x="-.5" y="-.5" width="2" height="2"><feGaussianBlur stdDeviation="8"/></filter></defs>${s}</svg>`);
}
const revela = (t) => suave(faixa(t, 0.4, 0.86));

async function quadro(p) {
  // a câmera recua na primeira metade (como no clipe original): do copão do hero aos três copões
  const tc = suave(faixa(p, 0, 0.55));
  const cam = { z: Z0 + (1 - Z0) * tc, b: HERO_BASE + (BASE - HERO_BASE) * tc };
  const camadas = [];
  for (const c of COPOS) {
    const r = c.nasce ? revela(faixa(p, c.nasce[0], c.nasce[1])) : 1;
    if (r <= 0) continue;
    const cx = 960 + cam.z * (c.x - 960);
    camadas.push(...(await copoNaTela(c, ALT * cam.z, cx, cam.b, r)));
  }
  camadas.push({ input: agua(p, cam), left: 0, top: 0 });
  return (await compor(camadas)).png().toBuffer();
}

const pastas = { desk: resolve(PUB, 'frames/sabores'), cel: resolve(PUB, 'frames/sabores-celular') };
for (const d of Object.values(pastas)) { rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); }
let bytesD = 0, bytesC = 0, nC = 0;
for (let i = 0; i < TOTAL; i++) {
  const png = await quadro(i / (TOTAL - 1));
  const nome = (n) => String(n).padStart(4, '0') + '.webp';
  await sharp(png).resize(1600, 900).webp({ quality: 74 }).toFile(resolve(pastas.desk, nome(i + 1)));
  bytesD += statSync(resolve(pastas.desk, nome(i + 1))).size;
  if (i % 2 === 0) {
    nC++;
    await sharp(png).extract({ left: 420, top: 0, width: 1080, height: 1080 }).resize(864, 864).webp({ quality: 72 }).toFile(resolve(pastas.cel, nome(nC)));
    bytesC += statSync(resolve(pastas.cel, nome(nC))).size;
  }
  if (i === 0) {
    await sharp(png).jpeg({ quality: 90 }).toFile(resolve(PUB, 'img/hero.jpg'));
    await sharp(png).extract({ left: 600, top: 0, width: 720, height: 1080 }).jpeg({ quality: 90 }).toFile(resolve(PUB, 'img/hero-celular.jpg'));
  }
  if (i === TOTAL - 1) {
    await sharp(png).jpeg({ quality: 90 }).toFile(resolve(PUB, 'img/sabores.jpg'));
    await sharp(png).extract({ left: 420, top: 0, width: 1080, height: 1080 }).jpeg({ quality: 90 }).toFile(resolve(PUB, 'img/sabores-celular.jpg'));
  }
  if (i % 20 === 0) console.log('quadro', i + 1, 'de', TOTAL);
}
writeFileSync(resolve(pastas.desk, 'manifest.json'), JSON.stringify({ count: TOTAL, fps: 30, width: 1600, height: 900, ext: 'webp', bytes: bytesD }, null, 2));
writeFileSync(resolve(pastas.cel, 'manifest.json'), JSON.stringify({ count: nC, fps: 15, width: 864, height: 864, ext: 'webp', bytes: bytesC }, null, 2));
console.log('filme dos copões pronto:', TOTAL, 'quadros +', nC, 'no celular');
