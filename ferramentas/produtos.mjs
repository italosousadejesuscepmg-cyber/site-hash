// Cards dos produtos para o trilho da seção "processo" (agora: produtos). 1024 × 1536 (2:3, o formato do .passo__foto).
// Fundo carvão dos posts com um brilho verde sálvia atrás do produto. Copões: as fotos recortadas (alfa). Ziggy,
// tabacos e sedas: embalagens inteiras de PNG de produtos. Narguilé: ilustração até chegar uma foto.
// Rodar: node ferramentas/produtos.mjs
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ID = 'D:/site hash/intentidade visual/';
const IG = 'D:/site hash/imagens instagram/WhatsApp Unknown 2026-12-06 at 13.41.52/';
const PNG = 'D:/site hash/PNG de produtos/';
const W = 1024, H = 1536;

const fundo = (cy = 0.46) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <linearGradient id="l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2a2a"/><stop offset="1" stop-color="#1a1c1a"/></linearGradient>
    <radialGradient id="g" cx=".5" cy="${cy}" r=".55"><stop offset="0" stop-color="#5c8c64" stop-opacity=".42"/><stop offset=".55" stop-color="#5c8c64" stop-opacity=".1"/><stop offset="1" stop-color="#5c8c64" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#l)"/><rect width="100%" height="100%" fill="url(#g)"/>
</svg>`);

const sombra = (cx, y, rx) => ({
  input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><filter id="b"><feGaussianBlur stdDeviation="18"/></filter></defs><ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="${rx * 0.12}" fill="#000" opacity=".6" filter="url(#b)"/></svg>`),
  left: 0, top: 0,
});

async function copao(arq, nome) {
  // a caixa do vidro (alfa cheio) para posicionar pela base
  const { data, info } = await sharp(ID + arq).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let y0 = 1e9, y1 = 0, x0 = 1e9, x1 = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const i = (y * info.width + x) * 4;
    if (data[i + 3] > 245 && data[i] + data[i + 1] + data[i + 2] > 330) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  }
  const alt = 1040, k = alt / (y1 - y0);
  const img = await sharp(ID + arq).resize(Math.round(info.width * k)).png().toBuffer();
  const base = 1250, left = Math.round(W / 2 - ((x0 + x1) / 2) * k), top = Math.round(base - y1 * k);
  await sharp(fundo(0.48)).composite([sombra(W / 2, base + 6, (x1 - x0) * k * 0.42), { input: img, left, top }])
    .webp({ quality: 86 }).toFile(resolve(RAIZ, `public/img/produto-${nome}.webp`));
}

// recorte de um post com as bordas esfumadas (máscara com cantos macios)
async function doPost(arq, caixa, nome, largura = 940, cy = 0.47) {
  const [x, y, w, h] = caixa;
  const lw = largura, lh = Math.round((h / w) * lw);
  const recorte = await sharp(IG + arq).extract({ left: x, top: y, width: w, height: h }).resize(lw, lh).png().toBuffer();
  const m = Math.round(Math.min(lw, lh) * 0.09);
  const mascara = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${lw}" height="${lh}"><defs><filter id="b"><feGaussianBlur stdDeviation="${m * 0.6}"/></filter></defs><rect x="${m}" y="${m}" width="${lw - 2 * m}" height="${lh - 2 * m}" rx="${m}" fill="#fff" filter="url(#b)"/></svg>`);
  const macio = await sharp(recorte).composite([{ input: mascara, blend: 'dest-in' }]).png().toBuffer();
  await sharp(fundo(cy)).composite([{ input: macio, left: Math.round((W - lw) / 2), top: Math.round(H * cy - lh / 2) }])
    .webp({ quality: 86 }).toFile(resolve(RAIZ, `public/img/produto-${nome}.webp`));
}

// embalagem recortada (alfa): apara a sobra transparente e encaixa inteira no card, apoiada na mesma base dos copões
// (a imagem deitada, como a das sedas, usa largura maior e fica no meio do card)
async function embalagem(arq, nome, largura = 700, meio = 0) {
  const { data, info } = await sharp(PNG + arq).trim().resize(largura, 1040, { fit: 'inside' }).png().toBuffer({ resolveWithObject: true });
  const base = meio ? Math.round(meio + info.height / 2) : 1250;
  await sharp(fundo(0.48)).composite([sombra(W / 2, base + 6, info.width * (meio ? 0.42 : 0.5)), { input: data, left: Math.round((W - info.width) / 2), top: base - info.height }])
    .webp({ quality: 88 }).toFile(resolve(RAIZ, `public/img/produto-${nome}.webp`));
}

// narguilé desenhado em linha (verde sálvia e dourado) enquanto não chega a foto
async function narguile() {
  const arte = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <!-- fumaça -->
    <path d="M512 250 C470 200 560 170 520 120 S470 60 520 20" stroke="#d4d4d4" stroke-opacity=".35" stroke-width="10"/>
    <path d="M540 260 C600 220 560 180 610 150" stroke="#d4d4d4" stroke-opacity=".22" stroke-width="8"/>
    <!-- fornilho e prato -->
    <path d="M462 300 h100 l-14 70 h-72 z" stroke="#c9a063" stroke-width="12"/>
    <path d="M400 400 q112 40 224 0" stroke="#c9a063" stroke-width="12"/>
    <!-- haste -->
    <path d="M512 372 V840" stroke="#5c8c64" stroke-width="22"/>
    <circle cx="512" cy="560" r="26" stroke="#5c8c64" stroke-width="14"/>
    <circle cx="512" cy="700" r="20" stroke="#5c8c64" stroke-width="12"/>
    <!-- vaso -->
    <path d="M462 850 h100 c0 70 150 110 150 250 c0 120 -90 180 -200 180 s-200 -60 -200 -180 c0 -140 150 -180 150 -250 z" stroke="#5c8c64" stroke-width="18"/>
    <path d="M352 1130 q160 40 320 0" stroke="#5c8c64" stroke-opacity=".5" stroke-width="10"/>
    <!-- mangueira -->
    <path d="M560 760 c160 -20 220 120 170 260 c-40 120 40 200 120 190" stroke="#c9a063" stroke-width="14"/>
    <path d="M850 1210 l40 -6" stroke="#c9a063" stroke-width="20"/>
  </g>
  <text x="512" y="1400" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" font-size="34" letter-spacing="10" fill="#d4d4d4" fill-opacity=".7">FOTO EM BREVE</text>
</svg>`;
  await sharp(fundo(0.5)).composite([{ input: Buffer.from(arte), left: 0, top: 0 }]).webp({ quality: 86 }).toFile(resolve(RAIZ, 'public/img/produto-narguile.webp'));
}

await copao('Copo de Melancia com Gelo e Condensação.png', 'melancia');
await copao('Copo de Laranja com Gelo e Condensação.png', 'laranja');
await copao('Copo de Refrigerante Verde Borbulhante.png', 'maca-verde');
await embalagem('essencia-de-narguile-ziggy-chocomenta.avif', 'ziggy-choco-menta');
await embalagem('essencia-de-narguile-ziggy-morango-e-laranja.avif', 'ziggy-morango-laranja');
await embalagem('0ebc265e-b9ec-42ae-b624-f560792f798b.png', 'parvathi');
await embalagem('Embalagem de Tabaco Amsterdam 25g.png', 'amsterdam');
await embalagem('Pacotes de Papel para Fumar em Camadas.png', 'sedas', 920, 740);
await narguile();
console.log('cards dos produtos prontos');
