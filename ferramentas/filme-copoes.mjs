// O "clipe 2" do palco com os copões da Hash no lugar das latas da Akari, usando A ÁGUA DO CLIPE ORIGINAL:
// as gotas que caem, as coroas, as espirais, as gotinhas no ar e o chão molhado vêm dos quadros originais
// (mecanica site/akari/arquivos/frames/sabores). Em cada quadro as latas são apagadas e os copões entram no lugar,
// na mesma posição e no mesmo tamanho relativo, acompanhando a câmera do original; a água é somada por cima (screen),
// então as espirais continuam passando em volta dos copões.
// Gera os mesmos arquivos de antes (motion/filme.js e motion/palco.js não mudam):
//   public/frames/sabores/0001–0143.webp (1600 × 900) + manifest.json
//   public/frames/sabores-celular/0001–0072.webp (recorte x 420–1500, 864 px) + manifest.json
//   public/img/hero.jpg, hero-celular.jpg (1º quadro) e sabores.jpg, sabores-celular.jpg (último)
// Medidas no fim (quadro 1920 × 1080): copões de 480 px de altura, base em 758, centros em 611, 964 e 1311
// (os das latas). No 1º quadro a câmera está 22% mais perto (copão do meio com 586 px, 389 de largura, base em 865).
// Mudou aqui, mude --x/--lata/--centro em hero.html/hero.css e a conta de atrás() em entrada.js.
// A versão com a água desenhada à mão ficou em filme-copoes-desenhado.mjs. Rodar: npm run filme
import sharp from 'sharp';
import { mkdirSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ID = 'D:/site hash/intentidade visual/';
const ORIG = 'D:/site hash/mecanica site/akari/arquivos/frames/sabores/';
const PUB = resolve(RAIZ, 'public');
const W = 1920, H = 1080, TOTAL = 143;
const ALT = 480, BASE = 758, LARG_LATA = 220; // copão no fim; largura da lata do meio no fim do original

const COPOS = [
  { id: 'laranja', arq: 'Copo de Laranja com Gelo e Condensação.png', x: 611, lado: true },
  { id: 'melancia', arq: 'Copo de Melancia com Gelo e Condensação.png', x: 964, lado: false },
  { id: 'maca-verde', arq: 'Copo de Refrigerante Verde Borbulhante.png', x: 1311, lado: true },
];

const limita = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (x) => x * x * (3 - 2 * x);
const nome = (n) => String(n).padStart(4, '0') + '.webp';
const original = async (i) => sharp(ORIG + nome(i + 1)).resize(W, H).removeAlpha().raw().toBuffer();
const lataPx = (d, i) => { const r = d[i], g = d[i + 1], b = d[i + 2]; const mx = Math.max(r, g, b); return mx > 70 && mx - Math.min(r, g, b) > 45; };

// 1. lê o original: a escala da câmera (largura da lata do meio) e quanto de cada lata lateral já existe
const medida = [];
for (let i = 0; i < TOTAL; i++) {
  const d = await original(i);
  let x0 = 1e9, x1 = 0;
  const conta = [0, 0];
  for (let y = 300; y < 700; y++) {
    for (let x = 800; x < 1120; x++) if (lataPx(d, (y * W + x) * 3)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    for (const [k, cx] of [[0, 611], [1, 1311]]) for (let x = cx - 110; x < cx + 110; x++) if (lataPx(d, (y * W + x) * 3)) conta[k]++;
  }
  medida.push({ larg: x1 - x0, cx: (x0 + x1) / 2, conta });
}
const media = (f, i, r = 3) => { let s = 0, n = 0; for (let j = i - r; j <= i + r; j++) if (j >= 0 && j < TOTAL) { s += f(medida[j]); n++; } return s / n; };
const fim = medida[TOTAL - 1];
const S0 = media(q => q.larg, 0) / LARG_LATA;
const cam = medida.map((m, i) => {
  const s = media(q => q.larg, i) / LARG_LATA;
  return {
    s,
    cx: media(q => q.cx, i),
    base: BASE + (s - 1) * (865 - BASE) / (S0 - 1), // 865 no 1º quadro (a base da lata do hero)
    p: [limita(media(q => q.conta[0], i, 2) / fim.conta[0]), limita(media(q => q.conta[1], i, 2) / fim.conta[1])],
  };
});

// 2. os copões
async function caixa(arq) {
  const { data, info } = await sharp(ID + arq).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const i = (y * info.width + x) * 4;
    if (data[i + 3] > 245 && data[i] + data[i + 1] + data[i + 2] > 330) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  return { x0, x1, y0, y1 };
}
for (const c of COPOS) { c.cx = await caixa(c.arq); c.original = await sharp(ID + c.arq).ensureAlpha().png().toBuffer(); }

// o copo na tela: altura do vidro, centro, base; "revela" (0–1) mostra de baixo para cima com borda macia
async function copoNaTela(c, alt, cx, base, revela) {
  const k = alt / (c.cx.y1 - c.cx.y0);
  const w = Math.round(1024 * k), h = Math.round(1536 * k);
  const { data, info } = await sharp(c.original).resize(w, h).raw().toBuffer({ resolveWithObject: true });
  const baseImg = c.cx.y1 * k;
  const corte = baseImg - revela * (baseImg + 40);
  for (let y = 0; y < h; y++) {
    const a = revela >= 1 ? 1 : limita((y - corte) / 60) * limita(revela * 1.6);
    for (let x = 0; x < w; x++) data[(y * w + x) * 4 + 3] *= a;
  }
  const refl = Buffer.alloc(data.length); // reflexo no chão molhado, de cabeça para baixo, sumindo
  for (let y = Math.ceil(baseImg); y < h; y++) {
    const src = Math.round(2 * baseImg - y);
    if (src < 0) continue;
    const f = Math.max(0, 1 - (y - baseImg) / (230 * alt / ALT)) ** 1.6 * 0.32;
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4, s = (src * w + x) * 4;
      refl[o] = data[s]; refl[o + 1] = data[s + 1]; refl[o + 2] = data[s + 2]; refl[o + 3] = data[s + 3] * f;
    }
  }
  const left = Math.round(cx - ((c.cx.x0 + c.cx.x1) / 2) * k), top = Math.round(base - baseImg);
  return [{ input: await sharp(refl, { raw: info }).png().toBuffer(), left, top }, { input: await sharp(data, { raw: info }).png().toBuffer(), left, top }];
}
async function compor(camadas) {
  const ok = [];
  for (const c of camadas) {
    const m = await sharp(c.input).metadata();
    const x0 = Math.max(0, c.left), y0 = Math.max(0, c.top), x1 = Math.min(W, c.left + m.width), y1 = Math.min(H, c.top + m.height);
    if (x1 <= x0 || y1 <= y0) continue;
    ok.push({ input: await sharp(c.input).extract({ left: x0 - c.left, top: y0 - c.top, width: x1 - x0, height: y1 - y0 }).png().toBuffer(), left: x0, top: y0 });
  }
  return sharp({ create: { width: W, height: H, channels: 3, background: '#000' } }).composite(ok).removeAlpha().raw().toBuffer();
}

// trata a região de uma lata do original (a lata, a tampa e o reflexo dela), com borda macia:
// cinza = tira a cor (a lata vira "água" dentro da espiral); some = apaga (o copão entra no lugar)
function apaga(d, cx, base, s, forca, cinza = 0) {
  if (forca <= 0 && cinza <= 0) return;
  const meia = (LARG_LATA / 2 + 14) * s, topo = base - 610 * s, chao = base + 270 * s, borda = 18 * s;
  for (let y = Math.max(0, Math.floor(topo - borda)); y < Math.min(H, chao + borda); y++) {
    const fy = suave(limita((y - topo + borda) / borda)) * suave(limita((chao + borda - y) / borda));
    for (let x = Math.max(0, Math.floor(cx - meia - borda)); x < Math.min(W, cx + meia + borda); x++) {
      const m = fy * suave(limita((meia + borda - Math.abs(x - cx)) / borda)), f = 1 - forca * m, g = cinza * m;
      const i = (y * W + x) * 3, l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
      d[i] = (d[i] + (l * 0.85 - d[i]) * g) * f; d[i + 1] = (d[i + 1] + (l * 0.85 - d[i + 1]) * g) * f; d[i + 2] = (d[i + 2] + (l * 0.9 - d[i + 2]) * g) * f;
    }
  }
}

// nas laterais, a lata do original começa a aparecer dentro da espiral no quadro F0. Dali em diante a região da
// espiral usa o último quadro sem lata (só água): ela sobe devagar e se desfaz, e o copão se forma de baixo para cima.
const F0 = [0, 1].map(k => Math.max(0, medida.findIndex(m => m.conta[k] / fim.conta[k] > 0.008) - 4));
// os dois copões nascem juntos (no original a lata da direita vinha depois)
const F0juntos = Math.min(...F0); F0[0] = F0[1] = F0juntos;
console.log('copões começam no quadro', F0juntos + 1);
const congelado = await Promise.all(F0.map(f => original(f)));
const ESPIRAL = 18; // quadros até a espiral sumir depois de F0
// os copões começam a nascer na hora das coroas de água (quadro 33, escolhido pelo cliente) e ficam inteiros em 26 quadros
const NASCE = 32, REVELA = 26;

function espiral(d, fonte, cx, base, s, k) {
  const meia = 190 * s, topo = base - 680 * s, chao = base + 330 * s, borda = 34 * s;
  const sobe = Math.round(k * 2.2 * s), fica = 1 - suave(limita((k - 4) / (ESPIRAL + 6)));
  for (let y = Math.max(0, Math.floor(topo - borda)); y < Math.min(H, chao + borda); y++) {
    const fy = suave(limita((y - topo + borda) / borda)) * suave(limita((chao + borda - y) / borda));
    const ys = Math.min(H - 1, y + sobe);
    for (let x = Math.max(0, Math.floor(cx - meia - borda)); x < Math.min(W, cx + meia + borda); x++) {
      const m = fy * suave(limita((meia + borda - Math.abs(x - cx)) / borda));
      const i = (y * W + x) * 3, j = (ys * W + x) * 3;
      for (let c = 0; c < 3; c++) d[i + c] = d[i + c] * (1 - m) + fonte[j + c] * fica * m;
    }
  }
}

async function quadro(i) {
  const c = cam[i];
  const agua = await original(i);
  const camadas = [];
  for (const [n, cp] of COPOS.entries()) {
    const x = cp.lado ? c.cx + c.s * (cp.x - 964) : c.cx;
    let r = 1;
    if (!cp.lado) apaga(agua, x, c.base, c.s, 1);
    else {
      const lado = n ? 1 : 0, k = i - F0[lado];
      r = suave(limita((i - NASCE) / REVELA));
      if (k > 0) espiral(agua, congelado[lado], x, c.base, c.s, k);
    }
    if (r > 0.01) camadas.push(...(await copoNaTela(cp, ALT * c.s, x, c.base, r)));
  }
  const fundo = await compor(camadas);
  for (let j = 0; j < fundo.length; j++) fundo[j] = 255 - ((255 - fundo[j]) * (255 - agua[j])) / 255; // screen: a água por cima
  return sharp(fundo, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer();
}

const pastas = { desk: resolve(PUB, 'frames/sabores'), cel: resolve(PUB, 'frames/sabores-celular') };
for (const d of Object.values(pastas)) { rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true }); }
let bytesD = 0, bytesC = 0, nC = 0;
for (let i = 0; i < TOTAL; i++) {
  const png = await quadro(i);
  await sharp(png).resize(1600, 900).webp({ quality: 76 }).toFile(resolve(pastas.desk, nome(i + 1)));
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
  if (i % 20 === 0) console.log('quadro', i + 1, 'de', TOTAL, 'escala', cam[i].s.toFixed(3), 'laterais', cam[i].p.map(v => v.toFixed(2)).join('/'));
}
writeFileSync(resolve(pastas.desk, 'manifest.json'), JSON.stringify({ count: TOTAL, fps: 30, width: 1600, height: 900, ext: 'webp', bytes: bytesD }, null, 2));
writeFileSync(resolve(pastas.cel, 'manifest.json'), JSON.stringify({ count: nC, fps: 15, width: 864, height: 864, ext: 'webp', bytes: bytesC }, null, 2));
console.log('filme dos copões pronto:', TOTAL, 'quadros +', nC, 'no celular');
