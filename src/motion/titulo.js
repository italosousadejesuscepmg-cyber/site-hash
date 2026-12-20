// Título do hero: as duas palavras com o mesmo corpo, o maior que cabe na metade sem passar da margem da página
// (a margem é a do lema, que fica no --gutter). No celular as palavras ficam empilhadas e cabem na largura.

export function titulo() {
  const el = document.querySelector('.titulo');
  const metades = [...el.querySelectorAll('.metade')];
  const palavras = metades.map(m => m.firstElementChild);
  const lema = document.querySelector('.hero__lema');
  const ajusta = () => {
    el.style.setProperty('--titulo', '100px');
    const emPe = matchMedia('(max-aspect-ratio: 4/5)').matches;
    const margem = lema.getBoundingClientRect().left;
    const cabe = Math.min(...metades.map(m => m.getBoundingClientRect().width - margem * (emPe ? 2 : 1)));
    const larga = Math.max(...palavras.map(p => p.getBoundingClientRect().width));
    el.style.setProperty('--titulo', `${Math.floor((100 * cabe) / larga)}px`);
  };
  ajusta();
  let quadro = 0;
  addEventListener('resize', () => { cancelAnimationFrame(quadro); quadro = requestAnimationFrame(ajusta); });
}
