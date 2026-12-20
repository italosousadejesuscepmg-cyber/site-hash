// Intro do hero: o comercial da lata (gota → coroa → espiral → lata) acelerado em ~6,2 s, tocado a cada carregamento
// da página (também ao recarregar: é a primeira impressão do site). Ele termina
// parado no último quadro, que é o próprio hero; aí a UI entra (motion/entrada.js). Sem íris, zoom nem clarão.
//
// - O vídeo acaba e fica no último quadro: nada troca por cima dele (um JPG no lugar piscava, porque a cor que o
//   navegador dá ao vídeo nunca bate 100% com a de uma imagem).
// - Rolar, clicar ou apertar uma tecla durante a intro acelera o vídeo até o fim (sem corte seco).
// - Quem pede movimento reduzido abre direto no quadro final em JPG.
// - Se o vídeo não começar em 3,5 s (rede ruim, autoplay bloqueado no modo de economia), abre no JPG.

import { lenis } from './rolagem.js';

const ESPERA = 3500;   // ms até desistir do vídeo
const PRESSA = 6;      // velocidade do vídeo depois de um gesto

export function intro({ reduzido, aoParar }) {
  const hero = document.querySelector('[data-hero]');
  const video = hero.querySelector('[data-video]');
  const quadro = hero.querySelector('[data-quadro]');
  const html = document.documentElement;
  // celular em pé recebe o recorte vertical do meio (720 × 1080): a lata inteira, metade do peso
  const emPe = matchMedia('(max-aspect-ratio: 4/5)').matches;

  let parou = false;
  const acelera = () => { if (!parou && !video.paused) video.playbackRate = PRESSA; };
  const gestos = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  const fim = () => {
    parou = true;
    html.classList.remove('na-intro');
    lenis?.start();
    gestos.forEach(g => removeEventListener(g, acelera));
    aoParar();
  };
  // sem vídeo: o quadro final em JPG, e o vídeo sai da página
  const semVideo = () => {
    if (parou) return;
    quadro.src = emPe ? `${import.meta.env.BASE_URL}img/hero-celular.jpg` : `${import.meta.env.BASE_URL}img/hero.jpg`;
    hero.classList.add('is-parado');
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.remove();
    fim();
  };

  if (reduzido) { semVideo(); return; }

  // a página não rola durante a intro (o gesto acelera o vídeo); o Lenis rolaria mesmo com overflow escondido
  html.classList.add('na-intro');
  lenis?.stop();
  gestos.forEach(g => addEventListener(g, acelera, { passive: true }));

  const desiste = setTimeout(semVideo, ESPERA);
  video.addEventListener('playing', () => clearTimeout(desiste), { once: true });
  video.addEventListener('ended', () => { if (!parou) fim(); }, { once: true });
  video.addEventListener('error', semVideo, { once: true });
  video.src = emPe ? `${import.meta.env.BASE_URL}video/intro-celular.mp4` : `${import.meta.env.BASE_URL}video/intro.mp4`;
  video.play().catch(semVideo);
}
