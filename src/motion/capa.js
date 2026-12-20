// Capa (página 1): a referência da Hash ganha vida sem mudar de desenho.
// - Entrada (depois da confirmação de idade): a fumaça aparece, o emblema sai do desfoque, as folhas sobem das quinas
//   e o menu desce, como no fim da abertura original.
// - Parada: a fumaça anda devagar, o emblema respira e as folhas balançam; tudo dorme quando a capa sai da tela.
// - Movimento reduzido: tudo só aparece, sem movimento contínuo.
import { gsap } from 'gsap';

export function capa({ reduzido }) {
  const raiz = document.querySelector('[data-capa]');
  if (!raiz) return;
  const emblema = raiz.querySelector('[data-capa-emblema]');
  const fumacas = raiz.querySelector('.capa__fumacas');
  const nuvens = [...raiz.querySelectorAll('.capa__fumaca')];
  const plantas = [...raiz.querySelectorAll('.capa__planta')];

  if (reduzido) {
    gsap.to([fumacas, emblema, ...plantas, '.nav'], { opacity: 1, duration: 0.6, ease: 'power1.out' });
    return;
  }

  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.fromTo(fumacas, { opacity: 0 }, { opacity: 1, duration: 2.4, ease: 'sine.out' }, 0)
    .fromTo(emblema, { opacity: 0, scale: 0.82, filter: 'blur(18px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 1.8, clearProps: 'filter' }, 0.25)
    .fromTo(plantas[0], { opacity: 0, yPercent: 40, rotation: -6 }, { opacity: 1, yPercent: 0, rotation: 0, duration: 2 }, 0.55)
    .fromTo(plantas[1], { opacity: 0, yPercent: 40, rotation: 6 }, { opacity: 1, yPercent: 0, rotation: 0, duration: 2 }, 0.65)
    .fromTo('.nav', { opacity: 0, y: -14, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.2, clearProps: 'filter' }, 0.9);

  // a cena continua viva (só transform e opacity)
  // a fumaça da esquerda anda para a direita devagar e sem parar: duas nuvens iguais, meia volta de distância,
  // cada uma nasce na esquerda, atravessa e some na direita
  const VOLTA = 48;
  const andam = [...raiz.querySelectorAll('[data-anda]')];
  const forca = parseFloat(getComputedStyle(andam[0]).opacity) || 0.5;
  const outras = nuvens.filter(n => !n.hasAttribute('data-anda'));
  const lacos = [
    ...andam.map((n, i) => gsap.timeline({ repeat: -1 })
      .fromTo(n, { x: () => -innerWidth * 0.1, y: 0 }, { x: () => innerWidth * 0.95, y: () => innerHeight * 0.06, duration: VOLTA, ease: 'none' }, 0)
      .fromTo(n, { opacity: 0 }, { opacity: forca, duration: VOLTA * 0.18, ease: 'sine.out' }, 0)
      .to(n, { opacity: 0, duration: VOLTA * 0.28, ease: 'sine.in' }, VOLTA * 0.72)
      .totalTime(VOLTA * (0.3 + i / 2))),
    gsap.to(outras[0], { xPercent: -5, yPercent: 4, rotation: -4, duration: 17, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
    gsap.to(outras[1], { xPercent: -7, yPercent: -5, duration: 20, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
    gsap.to(emblema, { y: -8, duration: 3.6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2 }),
    ...plantas.map((p, i) => gsap.to(p.querySelector('img'), {
      rotation: i ? -1.6 : 1.6, transformOrigin: i ? '100% 100%' : '0% 100%',
      duration: 3.4 + i * 0.6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 2.4,
    })),
  ];
  new IntersectionObserver(([e]) => lacos.forEach(l => (e.isIntersecting ? l.resume() : l.pause()))).observe(raiz);
}
