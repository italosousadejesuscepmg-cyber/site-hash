// Monta as imagens das seções com o material da marca Hash (as fotos dos copões, a fumaça, a folhagem e a logo),
// nos mesmos nomes, tamanhos e enquadramentos das imagens originais da Akari (public/img/*.webp).
// Também gera as imagens-guia para os vídeos novos (receitas-hash/).
// Rodar: npm run hash
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ID = 'D:/site hash/intentidade visual/';
const IMG = resolve(RAIZ, 'public/img');
const GUIA = resolve(RAIZ, 'receitas-hash');
mkdirSync(GUIA, { recursive: true });

const COPOS = {
  laranja: { arq: 'Copo de Laranja com Gelo e Condensação.png', cor: [255, 140, 30] },
  melancia: { arq: 'Copo de Melancia com Gelo e Condensação.png', cor: [235, 40, 40] },
  'maca-verde': { arq: 'Copo de Refrigerante Verde Borbulhante.png', cor: [60, 210, 60] },
};

// caixa do copo (onde o alfa é quase cheio): o brilho em volta fica de fora da medida
async function caixa(arq) {
  const { data, info } = await sharp(ID + arq).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = info.width, x1 = 0, y0 = info.height, y1 = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const a = data[(y * info.width + x) * 4 + 3];
    const r = data[(y * info.width + x) * 4], g = data[(y * info.width + x) * 4 + 1], b = data[(y * info.width + x) * 4 + 2];
    if (a > 245 && r + g + b > 330) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
}

// um copo na altura pedida (a do vidro), devolvendo também onde fica o vidro dentro da imagem escalada
async function copo(id, alturaVidro) {
  const c = COPOS[id];
  c.cx ??= await caixa(c.arq);
  const k = alturaVidro / c.cx.h;
  const w = Math.round(1024 * k), h = Math.round(1536 * k);
  const buf = await sharp(ID + c.arq).resize(w, h).png().toBuffer();
  return { buf, w, h, topo: Math.round(c.cx.y0 * k), base: Math.round(c.cx.y1 * k), meio: Math.round(((c.cx.x0 + c.cx.x1) / 2) * k) };
}

// opacidade numa imagem com alfa
async function opaco(input, a, opts = {}) {
  let p = sharp(input).ensureAlpha();
  if (opts.resize) p = p.resize(opts.resize);
  if (opts.flop) p = p.flop();
  if (opts.flip) p = p.flip();
  if (opts.blur) p = p.blur(opts.blur);
  if (opts.rotate) p = p.rotate(opts.rotate, { background: { r: 0, g: 0, b: 0, alpha: 0 } });
  const { data, info } = await p.raw().toBuffer({ resolveWithObject: true });
  for (let i = 3; i < data.length; i += 4) data[i] = Math.round(data[i] * a);
  return sharp(data, { raw: info }).png().toBuffer();
}

// reflexo: o copo de cabeça para baixo, sumindo para baixo
async function reflexo(cp, altura, forca = 0.32) {
  const vir = await sharp(cp.buf).flip().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { data, info } = vir;
  const ini = info.height - cp.base; // a base do copo vira o topo do reflexo
  for (let y = 0; y < info.height; y++) {
    const t = (y - ini) / altura;
    const f = y < ini ? 0 : Math.max(0, 1 - t) ** 1.6 * forca;
    for (let x = 0; x < info.width; x++) data[(y * info.width + x) * 4 + 3] *= f;
  }
  return { buf: await sharp(data, { raw: info }).png().toBuffer(), desloca: ini };
}

// o sharp não aceita camada maior que a tela nem fora dela: recorta cada camada na área visível
async function compor(base, W, H, camadas) {
  const ok = [];
  for (const c of camadas) {
    const m = await sharp(c.input).metadata();
    const x0 = Math.max(0, c.left), y0 = Math.max(0, c.top);
    const x1 = Math.min(W, c.left + m.width), y1 = Math.min(H, c.top + m.height);
    if (x1 <= x0 || y1 <= y0) continue;
    const input = await sharp(c.input).extract({ left: x0 - c.left, top: y0 - c.top, width: x1 - x0, height: y1 - y0 }).png().toBuffer();
    ok.push({ input, left: x0, top: y0 });
  }
  return sharp(base).composite(ok);
}

const brilho =  (w, h, cx, cy, rx, ry, [r, g, b], a = 0.5, fundo = '#000') => Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><radialGradient id="g" cx="${cx}" cy="${cy}" r="1" gradientTransform="translate(${cx} ${cy}) scale(${rx} ${ry}) translate(${-cx} ${-cy})" gradientUnits="userSpaceOnUse">
  <stop offset="0" stop-color="rgb(${r},${g},${b})" stop-opacity="${a}"/><stop offset=".45" stop-color="rgb(${r},${g},${b})" stop-opacity="${a * 0.3}"/><stop offset="1" stop-color="rgb(${r},${g},${b})" stop-opacity="0"/></radialGradient></defs>
  <rect width="100%" height="100%" fill="${fundo}"/><rect width="100%" height="100%" fill="url(#g)"/></svg>`);

const FUMACA = ID + 'smoke-concept-design-free-png.webp';
const FOLHA_DIR = ID + '10339686-m.png';           // folhas vindo do canto direito
const FOLHA_ESQ = ID + 'folhagem_virada_para_esquerda.png';

// ---------- cada copão no próprio "mundo": a cor da bebida, a fumaça, as folhas (16:9, 1920 px) ----------
async function sabor(id, nome) {
  const W = 1920, H = 1080;
  const cp = await copo(id, 820);
  const x = Math.round(W / 2 - cp.meio), y = 150 - cp.topo;
  const refl = await reflexo(cp, 260, 0.22);
  const camadas = [
    { input: await opaco(FUMACA, 0.55, { resize: { width: 2300 } }), left: -200, top: -120 },
    { input: await opaco(FUMACA, 0.35, { resize: { width: 1900 }, flop: true }), left: 300, top: 220 },
    { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></linearGradient></defs><rect y="${H * 0.62}" width="${W}" height="${H * 0.38}" fill="url(#c)"/></svg>`), left: 0, top: 0 },
    { input: refl.buf, left: x, top: y + cp.base + (cp.base - refl.desloca) - cp.base + 6 },
    { input: cp.buf, left: x, top: y },
    { input: await opaco(FOLHA_ESQ, 0.9, { resize: { width: 760 }, blur: 2.2 }), left: -60, top: H - 700 },
    { input: await opaco(FOLHA_DIR, 0.9, { resize: { width: 760 }, blur: 2.2 }), left: W - 700, top: H - 700 },
  ];
  (await compor(brilho(W, H, 960, 470, 900, 560, COPOS[id].cor, 0.55), W, H, camadas)).webp({ quality: 84 }).toFile(`${IMG}/sabor-${nome}.webp`);
}

// ---------- história: o emblema da Hash na fumaça (16:9, 1920 px) ----------
async function historia() {
  const W = 1920, H = 1080;
  const logo = await sharp(resolve(IMG, 'logo.webp')).resize({ height: 640 }).png().toBuffer();
  const m = await sharp(logo).metadata();
  (await compor(brilho(W, H, 960, 540, 820, 520, [240, 150, 50], 0.38, '#030303'), W, H, [
    { input: await opaco(FUMACA, 0.6, { resize: { width: 2400 } }), left: -260, top: -160 },
    { input: await opaco(FUMACA, 0.4, { resize: { width: 2000 }, flop: true }), left: 120, top: 260 },
    { input: logo, left: Math.round(W / 2 - m.width / 2), top: Math.round(H / 2 - m.height / 2) },
    { input: await opaco(FOLHA_ESQ, 1, { resize: { width: 700 }, blur: 1.5 }), left: -40, top: H - 640 },
    { input: await opaco(FOLHA_DIR, 1, { resize: { width: 700 }, blur: 1.5 }), left: W - 660, top: H - 640 },
  ])).webp({ quality: 84 }).toFile(`${IMG}/historia.webp`);
}

// ---------- onde encontrar: os três copões no balcão escuro, à direita (16:9, 1920 px) ----------
async function onde() {
  const W = 1920, H = 1080;
  const balcao = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>
    <linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2410"/><stop offset=".25" stop-color="#1c1006"/><stop offset="1" stop-color="#050302"/></linearGradient></defs>
    <rect y="${H * 0.78}" width="${W}" height="${H * 0.22}" fill="url(#m)"/>
    <rect y="${H * 0.78}" width="${W}" height="2" fill="#e8962e" opacity=".35"/></svg>`);
  const camadas = [{ input: await opaco(FUMACA, 0.45, { resize: { width: 2200 } }), left: -100, top: -260 }, { input: balcao, left: 0, top: 0 }];
  const fila = [['laranja', 990, 640], ['melancia', 1300, 700], ['maca-verde', 1610, 640]];
  for (const [id, cx, alt] of fila) {
    const cp = await copo(id, alt);
    const x = Math.round(cx - cp.meio), y = Math.round(H * 0.8) - cp.base;
    const refl = await reflexo(cp, 180, 0.3);
    camadas.push({ input: refl.buf, left: x, top: y + cp.base + (cp.base - refl.desloca) - cp.base + 4 });
    camadas.push({ input: cp.buf, left: x, top: y });
  }
  camadas.push({ input: await opaco(FOLHA_DIR, 0.85, { resize: { width: 620 }, blur: 3 }), left: W - 560, top: H - 560 });
  (await compor(brilho(W, H, 1400, 560, 900, 520, [240, 150, 50], 0.28, '#020202'), W, H, camadas)).webp({ quality: 84 }).toFile(`${IMG}/onde.webp`);
}

// ---------- processo: quatro recortes verticais 2:3 (1024 × 1536) ----------
async function passo(nome, id, { zoom, fx, fy, cor }) {
  const W = 1024, H = 1536;
  const c = COPOS[id];
  const base = await sharp(ID + c.arq).resize(Math.round(1024 * zoom), Math.round(1536 * zoom)).png().toBuffer();
  const m = await sharp(base).metadata();
  const left = Math.round(Math.min(Math.max(m.width * fx - W / 2, 0), m.width - W));
  const top = Math.round(Math.min(Math.max(m.height * fy - H / 2, 0), m.height - H));
  const recorte = await sharp(base).extract({ left, top, width: W, height: H }).png().toBuffer();
  (await compor(brilho(W, H, 512, 768, 700, 900, cor ?? c.cor, 0.35), W, H, [
    { input: recorte, left: 0, top: 0 },
    { input: await opaco(FUMACA, 0.25, { resize: { width: 1800 } }), left: -400, top: 200 },
  ])).webp({ quality: 84 }).toFile(`${IMG}/${nome}.webp`);
}

// ---------- guias para os vídeos novos: o copão onde a lata ficava ----------
async function guias() {
  const W = 1920, H = 1080;
  // hero: a lata ia de y 150 a 865 (715 px), centrada em x ≈ 959
  const cp = await copo('melancia', 715);
  const refl = await reflexo(cp, 220, 0.35);
  const x = Math.round(959 - cp.meio), y = 150 - cp.topo;
  (await compor({ create: { width: W, height: H, channels: 3, background: '#000' } }, W, H, [
    { input: refl.buf, left: x, top: y + cp.base + (cp.base - refl.desloca) - cp.base + 4 },
    { input: cp.buf, left: x, top: y },
  ])).jpeg({ quality: 92 }).toFile(`${GUIA}/guia-hero-copao.jpg`);
  // três copões: centros em 960 −349, +4, +351; topos em y ≈ 172 e bases em y ≈ 760
  const camadas = [];
  for (const [id, dx] of [['laranja', -349], ['melancia', 4], ['maca-verde', 351]]) {
    const c3 = await copo(id, 588);
    const r3 = await reflexo(c3, 200, 0.35);
    const xx = Math.round(960 + dx - c3.meio), yy = 172 - c3.topo;
    camadas.push({ input: r3.buf, left: xx, top: yy + c3.base + (c3.base - r3.desloca) - c3.base + 4 });
    camadas.push({ input: c3.buf, left: xx, top: yy });
  }
  (await compor({ create: { width: W, height: H, channels: 3, background: '#000' } }, W, H, camadas)).jpeg({ quality: 92 }).toFile(`${GUIA}/guia-tres-copoes.jpg`);
}

await sabor('melancia', 'melancia');
await sabor('laranja', 'laranja');
await sabor('maca-verde', 'maca-verde');
await historia();
await onde();
await passo('processo-gelo', 'melancia', { zoom: 2.6, fx: 0.5, fy: 0.16 });
await passo('processo-bebida', 'laranja', { zoom: 1.9, fx: 0.5, fy: 0.55 });
await passo('processo-energetico', 'maca-verde', { zoom: 2.2, fx: 0.48, fy: 0.3 });
await passo('processo-copao', 'melancia', { zoom: 1, fx: 0.5, fy: 0.5 });
await guias();
console.log('imagens da Hash prontas');
