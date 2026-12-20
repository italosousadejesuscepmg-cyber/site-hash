// Confirmação de idade (exigência para tabaco e bebida alcoólica). Lembra a resposta neste navegador.
// Enquanto está aberta, a página não rola; ao confirmar, a abertura começa.
import { gsap } from 'gsap';
import { lenis } from './rolagem.js';

const CHAVE = 'hash-maior-de-idade';
const ler = () => { try { return localStorage.getItem(CHAVE) === 'sim'; } catch { return false; } };
const gravar = () => { try { localStorage.setItem(CHAVE, 'sim'); } catch { /* navegação privada */ } };

export function idade(depois) {
  const portao = document.querySelector('[data-idade-portao]');
  if (ler() || !portao) { portao?.remove(); depois(); return; }

  const html = document.documentElement;
  portao.hidden = false;
  html.classList.add('na-intro');
  lenis?.stop();
  const sim = portao.querySelector('[data-idade="sim"]');
  requestAnimationFrame(() => sim.focus());

  portao.addEventListener('click', (e) => {
    const b = e.target.closest('[data-idade]');
    if (!b) return;
    if (b.dataset.idade === 'sim') {
      gravar();
      gsap.to(portao, { opacity: 0, duration: 0.6, ease: 'power2.inOut', onComplete: () => portao.remove() });
      depois();
    } else {
      portao.querySelector('[data-idade-recusa]').hidden = false;
      portao.querySelectorAll('[data-idade]').forEach((x) => (x.disabled = true));
    }
  });
  // o foco não sai do aviso
  portao.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = [...portao.querySelectorAll('button:not([disabled])')];
    if (!f.length) return;
    e.preventDefault();
    const i = f.indexOf(document.activeElement);
    f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  });
}
