// Gera os assets do site a partir dos arquivos originais em "D:\site hash\intentidade visual".
// Não redesenha nada: só tira o fundo xadrez que veio "colado" na logo, recorta as plantas
// da referência da Hero e gera as texturas de fumaça (ruído fractal) usadas na animação.
// Uso: npm run assets
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ORIGEM = 'D:/site hash/intentidade visual';
const SAIDA = fileURLToPath(new URL('../public/img/', import.meta.url));
mkdirSync(SAIDA, { recursive: true });

// ---------- 1. Logo: remove o xadrez (células de 40 px, cinza 180 / 216) ----------
async function logo() {
  const { data, info } = await sharp(`${ORIGEM}/logo.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, C = 4, CEL = 40, TOL = 13, BORDA = 4;
  const fundoProvavel = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * C;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      if (Math.max(r, g, b) - Math.min(r, g, b) > 10) continue; // tem cor: é desenho
      const v = (r + g + b) / 3;
      const claro = ((Math.floor(x / CEL) + Math.floor(y / CEL)) & 1) === 1;
      const esperado = claro ? 216 : 180;
      const pertoDaLinha = x % CEL < BORDA || x % CEL > CEL - BORDA || y % CEL < BORDA || y % CEL > CEL - BORDA;
      // na linha entre células o JPEG mistura os dois cinzas: aceita a faixa inteira
      const ok = pertoDaLinha ? (v >= 180 - TOL && v <= 242) : Math.abs(v - esperado) <= TOL;
      if (ok) fundoProvavel[y * W + x] = 1;
    }
  }
  // flood fill a partir da borda: só some o xadrez ligado ao lado de fora
  const fundo = new Uint8Array(W * H);
  const fila = [];
  for (let x = 0; x < W; x++) { fila.push(x, (H - 1) * W + x); }
  for (let y = 0; y < H; y++) { fila.push(y * W, y * W + W - 1); }
  while (fila.length) {
    const p = fila.pop();
    if (fundo[p] || !fundoProvavel[p]) continue;
    fundo[p] = 1;
    const x = p % W, y = (p / W) | 0;
    if (x > 0) fila.push(p - 1);
    if (x < W - 1) fila.push(p + 1);
    if (y > 0) fila.push(p - W);
    if (y < H - 1) fila.push(p + W);
  }
  // borda suave: pixel de desenho vizinho de fundo ganha alfa parcial
  const out = Buffer.from(data);
  for (let p = 0; p < W * H; p++) {
    if (fundo[p]) { out[p * 4 + 3] = 0; continue; }
    const x = p % W, y = (p / W) | 0;
    let viz = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < W && yy < H && fundo[yy * W + xx]) viz++;
    }
    if (viz >= 5) out[p * 4 + 3] = 110; else if (viz >= 3) out[p * 4 + 3] = 190;
  }
  const img = sharp(out, { raw: { width: W, height: H, channels: 4 } });
  // o PNG mestre fica fora de public/: não vai para o site, serve de original limpo
  const MESTRE = fileURLToPath(new URL('../originais-limpos/', import.meta.url));
  mkdirSync(MESTRE, { recursive: true });
  await img.clone().png({ compressionLevel: 9 }).toFile(`${MESTRE}logo-transparente.png`);
  await img.clone().webp({ quality: 92, alphaQuality: 100 }).toFile(`${SAIDA}logo.webp`);
  await img.clone().resize(160).webp({ quality: 90 }).toFile(`${SAIDA}logo-mini.webp`);
  console.log('logo ok', W, H);
}

// ---------- 2. Plantas: recorte por chave de verde da referência da Hero ----------
async function plantas() {
  const { data, info } = await sharp(`${ORIGEM}/pagina hero.jpeg`).raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const recortes = {
    esquerda: { x: 0, y: 290, w: 470, h: H - 290 },
    direita: { x: 680, y: 300, w: W - 680, h: H - 300 },
  };
  for (const [nome, r] of Object.entries(recortes)) {
    const buf = Buffer.alloc(r.w * r.h * 4);
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
      const i = ((r.y + y) * W + (r.x + x)) * 3;
      const R = data[i], G = data[i + 1], B = data[i + 2];
      const verde = G - Math.max(R, B);
      // alfa por "quanto é folha": verde dominante e com luz suficiente
      let a = (verde - 18) / 40;
      a *= Math.min(1, Math.max(0, (G - 45) / 50));
      a = Math.max(0, Math.min(1, a));
      const o = (y * r.w + x) * 4;
      // tira a contaminação cinza da fumaça das bordas (desmultiplica o fundo escuro)
      buf[o] = R; buf[o + 1] = G; buf[o + 2] = B; buf[o + 3] = Math.round(a * 255);
    }
    await sharp(buf, { raw: { width: r.w, height: r.h, channels: 4 } })
      .resize(r.w * 2, r.h * 2, { kernel: 'lanczos3' })
      .sharpen({ sigma: 0.8 })
      .webp({ quality: 90, alphaQuality: 95 })
      .toFile(`${SAIDA}planta-${nome}.webp`);
    console.log('planta', nome, r.w * 2, r.h * 2);
  }
}

// ---------- 3. Fumaça: texturas de ruído fractal com queda suave ----------
function ruido(semente) {
  const P = new Uint8Array(512);
  let s = semente;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  const G = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x), yf = y - Math.floor(y);
    const d = (h, dx, dy) => { const g = G[h & 7]; return g[0] * dx + g[1] * dy; };
    const aa = P[P[X] + Y], ab = P[P[X] + Y + 1], ba = P[P[X + 1] + Y], bb = P[P[X + 1] + Y + 1];
    const u = fade(xf), v = fade(yf);
    const l1 = d(aa, xf, yf) + u * (d(ba, xf - 1, yf) - d(aa, xf, yf));
    const l2 = d(ab, xf, yf - 1) + u * (d(bb, xf - 1, yf - 1) - d(ab, xf, yf - 1));
    return l1 + v * (l2 - l1);
  };
}

async function fumaca() {
  const T = 512;
  const variantes = [
    { semente: 11, esticar: 1.0, escala: 2.4 },
    { semente: 29, esticar: 1.6, escala: 2.0 }, // mais horizontal, para a faixa de baixo
    { semente: 47, esticar: 0.8, escala: 2.8 },
    { semente: 83, esticar: 1.3, escala: 2.2 },
  ];
  for (const [k, v] of variantes.entries()) {
    const n = ruido(v.semente), n2 = ruido(v.semente + 7);
    const buf = Buffer.alloc(T * T * 4);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const u = x / T - 0.5, w = (y / T - 0.5) * v.esticar;
      // borda irregular: o raio é perturbado pelo ruído, então o sprite não vira um disco
      const r = Math.sqrt(u * u + w * w) * 2 + n2(u * 3 + 20, w * 3 + 20) * 0.35;
      // domínio levemente distorcido: volume de nuvem com alguns fios
      const qx = n2(u * 1.7 + 3, w * 1.7) * 0.3, qy = n2(u * 1.7, w * 1.7 + 9) * 0.3;
      let f = 0, amp = 0.6, fr = v.escala * 0.7;
      for (let o = 0; o < 6; o++) { f += amp * n((u + qx) * fr + 10, (w + qy) * fr + 10); fr *= 2.0; amp *= 0.52; }
      f = Math.max(0, Math.min(1, 0.5 + f * 1.15));
      // janela radial dura: zera antes da borda do quadrado (senão aparecem linhas retas ao girar)
      const dist = Math.sqrt(u * u + (y / T - 0.5) ** 2);
      const janela = Math.max(0, Math.min(1, (0.48 - dist) / 0.16));
      const queda = Math.max(0, Math.min(1, 1 - r)) * janela * janela;
      let a = Math.pow(f, 1.8) * Math.pow(queda, 1.4) * 1.6;
      a = Math.max(0, Math.min(1, a));
      const o = (y * T + x) * 4;
      const tom = 205 + f * 40;
      buf[o] = tom; buf[o + 1] = tom; buf[o + 2] = tom; buf[o + 3] = Math.round(a * 255);
    }
    await sharp(buf, { raw: { width: T, height: T, channels: 4 } })
      .blur(2.5)
      .webp({ quality: 80, alphaQuality: 80 })
      .toFile(`${SAIDA}fumaca-${k + 1}.webp`);
  }
  console.log('fumaça ok');
}

await logo();
await plantas();
await fumaca();
