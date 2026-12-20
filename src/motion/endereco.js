// Onde encontrar: o vídeo de drone até a Hash no fundo da seção.
// - Computador: o recorte horizontal (endereco-largo). Celular em pé: o vídeo original em pé, que cabe na tela.
// - Só carrega e toca quando a seção chega perto da tela; pausa quando sai.
// - Movimento reduzido: fica a primeira imagem do vídeo, parada.
export function endereco({ reduzido }) {
  const v = document.querySelector('[data-endereco]');
  if (!v) return;
  const emPe = matchMedia('(max-aspect-ratio: 4/5)').matches;
  const nome = emPe ? 'endereco' : 'endereco-largo';
  v.poster = emPe ? `${import.meta.env.BASE_URL}img/endereco-poster.jpg` : `${import.meta.env.BASE_URL}img/endereco-largo.jpg`;
  if (reduzido) return;
  let pronto = false;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) {
      if (!pronto) {
        pronto = true;
        v.innerHTML = `<source src="${import.meta.env.BASE_URL}video/${nome}.webm" type="video/webm"><source src="${import.meta.env.BASE_URL}video/${nome}.mp4" type="video/mp4">`;
        v.load();
      }
      v.play().catch(() => {});
    } else if (pronto) v.pause();
  }, { rootMargin: '300px 0px' }).observe(v);
}