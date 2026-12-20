# Vídeos novos da Hash: o que gerar e como

O site já roda com a mecânica original. Só faltam os dois vídeos com os copões no lugar das latas da Akari.
Quando eles chegarem, eu troco os arquivos, acerto as medidas e testo tudo.

## O que você vai gerar

| vídeo | começa em | termina em | duração |
|---|---|---|---|
| 1. Abertura | tela preta, uma gota caindo | `guia-hero-copao.jpg` (o copão de melancia parado no meio) | 10 a 12 s |
| 2. Passagem | `guia-hero-copao.jpg` (tem que ser igual ao fim do vídeo 1) | `guia-tres-copoes.jpg` (os três copões em linha) | 8 a 10 s |

- **Qualidade:** 1080p (1920 × 1080), na horizontal (16:9).
- **Gerador:** qualquer um que aceite **imagem do primeiro e do último quadro** e/ou um **vídeo de referência**: Kling, Wan, Seedance ou Runway (é pago).
- **Antes do vídeo final:** faça primeiro um teste curto em 720p, que custa menos.

## Arquivos desta pasta

- **`guia-hero-copao.jpg`:** o último quadro da abertura e o primeiro da passagem. O copão está no mesmo lugar e no mesmo tamanho da lata do site.
- **`guia-tres-copoes.jpg`:** o último quadro da passagem. Os três copões estão nas posições das três latas.
- **`video-referencia-abertura-akari.mp4`** e **`video-referencia-passagem-akari.mp4`:** os vídeos originais. Use como vídeo de referência de movimento (câmera, tempo, gota, coroa, espiral).
- **`ref-akari-1-gota.jpg`** e **`ref-akari-2-coroa.jpg`:** o visual da água para copiar.

## Vídeo 1: abertura (cole no gerador)

- **Primeiro quadro:** pode deixar em branco ou usar `ref-akari-1-gota.jpg`.
- **Último quadro:** `guia-hero-copao.jpg`.
- **Vídeo de referência (se o gerador aceitar):** `video-referencia-abertura-akari.mp4`.

```
Cinematic product commercial on pure black above a still, glossy black water surface that mirrors what is above it.
A single drop of crystal-clear water falls in extreme slow motion and hits the black surface, opening a crown splash
with pointed tips and flying droplets. The water rises in a twisting spiral, tightens into a swirling column, and inside
it a tall clear plastic party cup filled with an icy red watermelon drink forms from the bottom up: the bottom is
already the finished cup seen through the moving water, the top is still water turning into the cup. The water runs
off and the cup stands still in the center, with fresh cold condensation, a big ice cube on top, soft ripples at its base
and a mirror reflection below. The last frame must match the end image exactly: same cup, same size and position.
Same camera movement and timing as the reference video, one continuous shot. Thin crisp rim lights on both edges,
soft top light. Photorealistic, extreme slow motion. No text, no letters, no logos.
```

## Vídeo 2: passagem (cole no gerador)

- **Primeiro quadro:** `guia-hero-copao.jpg`.
- **Último quadro:** `guia-tres-copoes.jpg`.
- **Vídeo de referência:** `video-referencia-passagem-akari.mp4`.

```
Cinematic product commercial on pure black above a still, glossy black water surface that mirrors what is above it.
It starts exactly on the first image: one tall clear plastic party cup with an icy red watermelon drink in the center.
On each side of it, at the same distance, a drop of crystal-clear water falls and hits the black surface, opening a
crown splash; each splash rises in a twisting water spiral, tightens into a swirling column, and inside it a new cup
forms from the bottom up: an orange drink cup on the left and a bright green drink cup on the right. The camera pulls
back slightly. It ends exactly on the last image: three cups in a row, evenly spaced, with condensation, ripples and
mirror reflections. The middle cup never changes. Same camera movement and timing as the reference video, one
continuous shot. Photorealistic, extreme slow motion. No text, no letters, no logos.
```

## Dicas

- **A água tem que ser água:** se ela sair parecendo plástico ou vidro, acrescente ao prompt: `real liquid water, never plastic film, cellophane, glass or ice`.
- **Fundo preto:** se o fundo sair cinza, não tem problema. Eu baixo o preto com o ffmpeg, como o projeto original manda.
- **Se o gerador pular a espiral:** gere imagens-guia de cada trecho (gota, coroa, espiral, copo se formando) num gerador de imagem, com o `guia-hero-copao.jpg` como referência. Os prompts originais estão em `D:\site hash\mecanica site\akari\arquivos\receitas\video\`; troque "beer can" por "clear plastic party cup with an icy colored drink".
- **O que me mandar:** os dois MP4 nesta pasta. O resto é comigo:
  - deixar o fundo em preto puro;
  - acelerar a abertura com o `rampa.mjs`;
  - gerar os 143 quadros da passagem e o recorte de celular;
  - medir os copões e acertar `--k`, `--lata`, `--folga` e `--centro` (em `hero.css`) e os `--x` (em `hero.html`);
  - trocar `hero.jpg` e `sabores.jpg`;
  - conferir no computador e no celular.
