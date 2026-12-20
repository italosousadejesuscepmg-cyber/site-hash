// Palco: o hero fica preso na tela (sticky) enquanto a rolagem passa o clipe 2 quadro a quadro, nos dois sentidos:
// as outras duas latas nascem da água ao lado da primeira e param em linha. Nada trava a página.
//
// - Só o filme segue a rolagem (Lenis suaviza). Os textos trocam por marcos, por tempo (motion/entrada.js):
//   no começo as palavras voltam para trás da lata; no último quadro a UI dos sabores sobe.
// - O 1º quadro do clipe casa com o último da intro (arquivos/fonte/sabores.sh): o filme entra por cima dela numa fusão curta,
//   presa à rolagem, e a intro some por baixo quando ele está inteiro.
// - No celular o clipe é o recorte quadrado; ele encolhe junto com o recuo da câmera até as três latas caberem.
// - Movimento reduzido: sem quadros, o quadro das três latas entra num fade.
import { entraHero, saiHero, entraSabores, saiSabores } from './entrada.js';
import { filme } from './filme.js';
import { lenis, rolagem } from './rolagem.js';

// marcos, em telas de rolagem desde o topo do palco
const SAI = 0.06;      // as palavras voltam para trás da lata
const COMEÇA = 0.12;   // o filme começa a entrar por cima da intro…
const FUNDIDO = 0.2;   // …e está inteiro
const FIM = 2.7;       // último quadro: as três latas
const TELAS = 3.4;     // as três latas paradas com a UI até o palco subir
// rolando rápido, o filme não atropela os textos: ele segue a rolagem amortecido e leva no mínimo 2,2 s do 1º ao último
// quadro (a saída das palavras, de 0,45 s, termina antes de as gotas chegarem onde elas estavam)
const VMAX = 1 / 2.2;  // fração do filme por segundo, no máximo
const SEGUE = 9;       // quão colado o filme anda na rolagem (maior = mais colado)
const ESPERA = 0.4;    // s: o filme espera as palavras voltarem para trás da lata antes de sair do 1º quadro
const limita = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { const t = limita((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function palco({ reduzido }) {
  const seção = document.querySelector('[data-palco]');
  const hero = seção.querySelector('[data-hero]');
  const tela = hero.querySelector('[data-sabores-tela]');
  const quadro = hero.querySelector('[data-sabores-quadro]');
  const largo = hero.querySelector('[data-largo]');
  const sabores = hero.querySelector('[data-sabores]');
  const latas = [...hero.querySelectorAll('.lata')];
  const véus = [...hero.querySelectorAll('[data-veu]')];
  const emPé = matchMedia('(max-aspect-ratio: 4/5)').matches;
  const sufixo = emPé ? '-celular' : '';
  seção.style.setProperty('--telas', TELAS);

  const f = reduzido ? null : filme({ canvas: tela, base: `${import.meta.env.BASE_URL}frames/sabores${sufixo}` });
  let temQuadro = false;
  f?.primeiro.then(() => { temQuadro = true; });
  if (reduzido) quadro.src = `${import.meta.env.BASE_URL}img/sabores${sufixo}.jpg`;
  // no celular, o quadrado encolhe até caber na largura com 6 px de folga de cada lado
  const sFim = () => (emPé ? Math.min(1, (innerWidth - 12) / largo.offsetWidth) : 1);
  hero.style.setProperty('--s', sFim());

  let topo = 0, alto = innerHeight;
  const mede = () => { topo = seção.getBoundingClientRect().top + scrollY; alto = hero.offsetHeight; hero.style.setProperty('--s', sFim()); };
  mede();
  addEventListener('resize', mede, { passive: true });

  // ---------- marcos (o fim é pelo filme, não pela rolagem: a UI só sobe quando ele chegou ao último quadro) ----------
  let estado = 'hero';  // hero | filme | sabores
  let saiuEm = -1e9;    // quando as palavras começaram a sair
  function marca(y, p) {
    const novo = y < SAI ? 'hero' : p >= 0.995 ? 'sabores' : 'filme';
    if (novo === estado) return;
    const antes = estado;
    estado = novo;
    hero.dataset.estado = novo;
    if (antes === 'hero') saiuEm = performance.now();
    if (antes === 'sabores') { solta(); saiSabores({ reduzido }); }
    if (antes === 'hero') saiHero({ reduzido });
    if (novo === 'hero') entraHero({ reduzido });
    if (novo === 'sabores') entraSabores({ reduzido });
  }

  // ---------- a cada quadro de rolagem ----------
  let t = 0, antes = performance.now();
  function desenha() {
    const agora = performance.now();
    const dt = Math.min(0.05, (agora - antes) / 1000);
    antes = agora;
    const y = (scrollY - topo) / alto;
    let alvo = limita((y - COMEÇA) / (FIM - COMEÇA));
    // rolando rápido, a rolagem já passou do começo enquanto as palavras saem: o filme segura o 1º quadro até lá
    if (!reduzido && t === 0 && (agora - saiuEm) / 1000 < ESPERA) alvo = 0;
    if (reduzido) t = alvo;
    else {
      const passo = (alvo - t) * (1 - Math.exp(-SEGUE * dt)), teto = VMAX * dt;
      t += Math.max(-teto, Math.min(teto, passo));
      if (Math.abs(alvo - t) < 0.0005) t = alvo;
    }
    const p = t;
    // fusão presa à rolagem: o filme cobre a intro entre COMEÇA e FUNDIDO (só depois que o 1º quadro chegou)
    const cobre = (reduzido || temQuadro) ? limita((y - COMEÇA) / (FUNDIDO - COMEÇA)) : 0;
    if (f) { tela.style.opacity = cobre; f.mostra(Math.round(p * (f.total - 1))); }
    else quadro.style.opacity = cobre;
    hero.classList.toggle('em-sabores', cobre >= 1);
    if (emPé) hero.style.setProperty('--s-video', reduzido ? sFim() : 1 + (sFim() - 1) * suave(0, 0.5, p));
    marca(y, p);
    return t !== alvo || (agora - saiuEm) / 1000 < ESPERA; // continua pedindo quadro enquanto o filme não alcançou a rolagem
  }
  rolagem(desenha);
  f?.primeiro.then(desenha);

  // ---------- foco numa lata: as outras escurecem, o nome acende ----------
  let fixo = null;  // sabor escolhido (clique); o hover só acende enquanto o mouse está em cima
  function foca(sabor) {
    if (estado !== 'sabores') sabor = null;
    sabores.classList.toggle('tem-foco', !!sabor);
    latas.forEach(l => l.classList.toggle('is-foco', l.dataset.sabor === sabor));
    véus.forEach(v => v.classList.toggle('is-apagada', !!sabor && v.dataset.veu !== sabor));
  }
  function escolhe(sabor) {
    fixo = fixo === sabor ? null : sabor;
    latas.forEach(l => l.setAttribute('aria-pressed', String(l.dataset.sabor === fixo)));
    foca(fixo ?? sabor);
  }
  function solta() {
    fixo = null;
    latas.forEach(l => l.setAttribute('aria-pressed', 'false'));
    foca(null);
  }
  latas.forEach(l => {
    const s = l.dataset.sabor;
    l.addEventListener('pointerenter', e => e.pointerType === 'mouse' && foca(s));
    l.addEventListener('pointerleave', e => e.pointerType === 'mouse' && foca(fixo));
    l.addEventListener('focus', () => foca(s));
    l.addEventListener('blur', () => foca(fixo));
    l.addEventListener('click', () => escolhe(s));
  });

  // ---------- links: "sabores" rola até as três latas (o filme passa no caminho), a marca volta ao topo ----------
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href="#sabores"], a[href="#inicio"]');
    if (!a) return;
    e.preventDefault();
    const px = a.getAttribute('href') === '#sabores' ? topo + FIM * alto + 2 : 0;
    if (lenis) lenis.scrollTo(px, { duration: 2.4 });
    else scrollTo({ top: px, behavior: 'instant' });
  });
}
