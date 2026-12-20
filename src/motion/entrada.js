// Entradas e saídas da UI do palco, por tempo (nunca por scrub):
// - hero: as palavras saem de trás da lata, o menu desce do desfoque e os textos sobem pela máscara de linha;
//   na saída, as palavras voltam para trás da lata e os textos descem.
// - sabores: os nomes das latas e os textos sobem pela máscara; na saída, descem.
// Com movimento reduzido, tudo só aparece e some.
import { gsap } from 'gsap';

const $ = s => [...document.querySelectorAll(s)];
const emPé = () => matchMedia('(max-aspect-ratio: 4/5)').matches;
// quanto a palavra anda (em % da largura) para sumir inteira atrás da lata: o recorte de cada metade vai até a borda
// da lata, então ela precisa andar a própria largura mais a folga entre a metade e a lata (78 de 428 px do miolo)
const atrás = () => {
  const [m1, m2] = $('.metade');
  // Hash: o miolo é o copão (389) + 78 de folga de cada lado = 545
  const folga = ((m2.getBoundingClientRect().left - m1.getBoundingClientRect().right) * 78) / 545;
  return $('[data-entra="titulo"]').map(p => (100 * (p.offsetWidth + folga)) / p.offsetWidth + 2);
};

// primeira entrada, quando a intro para: o hero e o menu
export function entrada({ reduzido }) {
  const tl = entraHero({ reduzido });
  if (reduzido) gsap.to('.nav', { opacity: 1, duration: 0.6, ease: 'power1.out' });
  else tl.fromTo('.nav', { opacity: 0, y: -14, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.2, clearProps: 'filter' }, 0.35);
  return tl;
}

export function entraHero({ reduzido }) {
  const tl = gsap.timeline({ defaults: { ease: 'expo.out', overwrite: 'auto' } });
  const alvos = ['[data-entra="titulo"]', '[data-entra="fio"]', '[data-entra="linha"]'];
  if (reduzido) return tl.set(alvos, { clearProps: 'transform' }).to(alvos, { opacity: 1, duration: 0.6, ease: 'power1.out' });
  const [esq, dir] = $('[data-entra="titulo"]');
  // as palavras deslizam para fora de trás da lata (no celular, sobem e descem a partir dela)
  if (emPé()) {
    tl.fromTo(esq, { opacity: 1, xPercent: 0, yPercent: 105 }, { yPercent: 0, duration: 1.5 }, 0)
      .fromTo(dir, { opacity: 1, xPercent: 0, yPercent: -105 }, { yPercent: 0, duration: 1.5 }, 0.06);
  } else {
    const [a, b] = atrás();
    tl.fromTo(esq, { opacity: 1, yPercent: 0, xPercent: a }, { xPercent: 0, duration: 1.7 }, 0)
      .fromTo(dir, { opacity: 1, yPercent: 0, xPercent: -b }, { xPercent: 0, duration: 1.7 }, 0);
  }
  return tl
    .fromTo('[data-entra="fio"]', { opacity: 1, scaleX: 0, transformOrigin: 'left' }, { scaleX: 1, duration: 1.2 }, 0.55)
    .fromTo('[data-entra="linha"]', { opacity: 1, yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: 0.07 }, 0.6);
}

export function saiHero({ reduzido }) {
  const tl = gsap.timeline({ defaults: { ease: 'power3.in', overwrite: 'auto' } });
  const alvos = ['[data-entra="titulo"]', '[data-entra="fio"]', '[data-entra="linha"]'];
  if (reduzido) return tl.to(alvos, { opacity: 0, duration: 0.4, ease: 'power1.out' });
  const [esq, dir] = $('[data-entra="titulo"]');
  // as palavras voltam para trás da lata pelo mesmo recorte da entrada
  if (emPé()) tl.to(esq, { yPercent: 105, duration: 0.45 }, 0).to(dir, { yPercent: -105, duration: 0.45 }, 0);
  else {
    const [a, b] = atrás();
    tl.to(esq, { xPercent: a, duration: 0.45 }, 0).to(dir, { xPercent: -b, duration: 0.45 }, 0);
  }
  return tl
    .to('[data-entra="linha"]', { yPercent: 110, duration: 0.4, stagger: 0.03 }, 0)
    .to('[data-entra="fio"]', { scaleX: 0, transformOrigin: 'right', duration: 0.4 }, 0);
}

export function entraSabores({ reduzido }) {
  const sabores = document.querySelector('[data-sabores]');
  const tl = gsap.timeline({ defaults: { ease: 'expo.out', overwrite: 'auto' }, onStart: () => sabores.classList.add('is-on', 'is-cheio') });
  const linhas = '[data-entra-sabores]';
  if (reduzido) return tl.set(linhas, { clearProps: 'transform' }).fromTo(sabores, { opacity: 0 }, { opacity: 1, duration: 0.6 });
  gsap.set(sabores, { opacity: 1 });
  return tl
    .fromTo('.lata [data-entra-sabores]', { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: 0.06 }, 0.1)
    .fromTo('.sabores__lema [data-entra-sabores]', { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: 0.07 }, 0.35)
    .add(seta('[data-sabores-seta]'), 0.5);
}

export function saiSabores({ reduzido }) {
  const sabores = document.querySelector('[data-sabores]');
  const tl = gsap.timeline({ defaults: { ease: 'power3.in', overwrite: 'auto' }, onComplete: () => sabores.classList.remove('is-on') });
  sabores.classList.remove('is-cheio', 'tem-foco');
  if (reduzido) return tl.to(sabores, { opacity: 0, duration: 0.4, ease: 'power1.out' });
  return tl
    .to('[data-entra-sabores]', { yPercent: 110, duration: 0.45, stagger: 0.02 }, 0)
    .to('[data-sabores-seta] .seta__circulo', { opacity: 0, scale: 0.85, duration: 0.45 }, 0)
    .set('[data-sabores-seta] .seta__circulo', { clearProps: 'opacity,transform' });
}

// a seta: o anel se desenha a partir do topo, a ponta entra da esquerda e as linhas sobem
function seta(qual) {
  const tl = gsap.timeline({ defaults: { ease: 'expo.out', overwrite: 'auto' } });
  tl.set(qual, { opacity: 1 })
    .fromTo(`${qual} .seta__anel circle`, { attr: { 'stroke-dasharray': '0 1000' } }, { attr: { 'stroke-dasharray': '1000 0' }, duration: 1.6, ease: 'power3.inOut' }, 0)
    .fromTo(`${qual} .seta__ponta`, { x: -14, opacity: 0 }, { x: 0, opacity: 1, duration: 1 }, 0.35)
    .fromTo(`${qual} .linha > span`, { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: 0.07 }, 0.15);
  return tl;
}
