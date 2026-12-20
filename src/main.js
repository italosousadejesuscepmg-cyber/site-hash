import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/montserrat/wght.css';
import '@fontsource/sedgwick-ave-display/latin-400.css';
import '@fontsource/sedgwick-ave-display/latin-ext-400.css';
import './styles/tokens.css';
import './styles/base.css';
import './sections/nav.css';
import './sections/hero.css';
import './sections/secoes.css';
import './sections/idade.css';
import './sections/capa.css';
import './sections/tabacaria.css';
import './styles/marca.css';
import './estilo.js';

import { intro } from './motion/intro.js';
import { entraHero } from './motion/entrada.js';
import { titulo } from './motion/titulo.js';
import { nav } from './motion/nav.js';
import { palco } from './motion/palco.js';
import { barra } from './motion/barra.js';
import { secoes } from './motion/secoes.js';
import { trilho } from './motion/trilho.js';
import { idade } from './motion/idade.js';
import { capa } from './motion/capa.js';
import { endereco } from './motion/endereco.js';

const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
history.scrollRestoration = 'manual';
scrollTo(0, 0);

nav();
barra();
secoes({ reduzido });
trilho();
endereco({ reduzido });
// o corpo do título depende da fonte: mede antes da UI entrar
const fonte = Promise.all([document.fonts.load('100px "BlowBrush"'), document.fonts.load('400 16px "Montserrat Variable"')]).catch(() => {});
// Hash: a confirmação de idade (tabaco e bebida alcoólica) vem antes de tudo.
// Página 1 é a capa (a referência da Hash, com o menu). Página 2 é o palco do ProfLazy: ele abre parado no quadro do
// copão (o caminho sem vídeo do intro.js) e o título sai de trás do copão quando o palco chega na tela.
idade(() => {
  capa({ reduzido });
  intro({
    reduzido: true,
    aoParar: async () => {
      await fonte;
      titulo();
      palco({ reduzido });
      const hero = document.querySelector('[data-hero]');
      const chega = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        chega.disconnect();
        if (hero.dataset.estado === 'hero') entraHero({ reduzido });
      }, { threshold: 0.55 });
      chega.observe(hero);
    },
  });
});
