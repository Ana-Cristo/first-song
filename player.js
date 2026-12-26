import { renderer } from './render.js';
import { createCaptions } from './captions.js';

const canvas = document.querySelector('canvas');
const main = document.querySelector('main');
const status = document.querySelector('#status');

const duration = 40;
const audioStart = 90;
const fadeDuration = 5;

const targetFPS = 30;
const frameInterval = 1000 / targetFPS;

let draw = null;
let startTime = 0;
let lastRender = 0;
let raf = 0;
let started = false;
let audioCycle = -1;

const small = matchMedia('(pointer: coarse)').matches;

// Legendas
const captions = createCaptions(main);

// Áudio
const audio = new Audio(
  new URL('./songs/oceano.mp3', import.meta.url)
);

audio.preload = 'auto';
audio.volume = 1;

let audioReady = false;
let rendererReady = false;

// Botão em formato de tubarão
const startButton = document.createElement('button');

startButton.setAttribute('aria-label', 'Entrar no oceano');

startButton.innerHTML = `
  <svg viewBox="0 0 260 125" aria-hidden="true">
    <path
      d="
        M 12,61
        L 42,35
        L 39,55
        Q 55,43 76,42
        L 99,12
        L 116,43
        Q 157,34 193,45
        L 240,58
        L 215,66
        L 195,69
        Q 158,83 125,75
        L 105,112
        L 91,76
        Q 61,76 40,65
        L 42,91
        Z
      "
      fill="rgba(5, 39, 57, 0.88)"
      stroke="rgba(190, 225, 238, 0.65)"
      stroke-width="1.2"
      stroke-linejoin="round"
    />
    <circle cx="187" cy="52" r="2" fill="#d9edf3"/>
  </svg>

  <span>MERGULHAR</span>
`;

Object.assign(startButton.style, {
  position: 'fixed',
  left: '50%',
  top: '50%',
  transform: 'translate(-50%, -50%)',
  width: '230px',
  height: '115px',
  padding: '0',
  border: 'none',
  background: 'transparent',
  cursor: 'pointer',
  zIndex: '10',
  opacity: '0',
  display: 'none',
  transition: 'opacity 1.5s ease, filter 0.5s ease, transform 0.5s ease',
  filter: 'drop-shadow(0 0 8px rgba(110, 190, 220, 0.12))'
});

const sharkSvg = startButton.querySelector('svg');

Object.assign(sharkSvg.style, {
  width: '100%',
  height: '100%',
  display: 'block'
});

const sharkText = startButton.querySelector('span');

Object.assign(sharkText.style, {
  position: 'absolute',
  left: '52%',
  top: '49%',
  transform: 'translate(-50%, -50%)',
  color: 'rgba(235, 246, 250, 0.92)',
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontSize: '10px',
  letterSpacing: '3px',
  whiteSpace: 'nowrap',
  pointerEvents: 'none'
});

startButton.addEventListener('mouseenter', () => {
  startButton.style.filter =
    'drop-shadow(0 0 16px rgba(120, 205, 235, 0.4))';

  startButton.style.transform =
    'translate(-50%, -50%) scale(1.07)';
});

startButton.addEventListener('mouseleave', () => {
  startButton.style.filter =
    'drop-shadow(0 0 8px rgba(110, 190, 220, 0.12))';

  startButton.style.transform =
    'translate(-50%, -50%) scale(1)';
});

main.appendChild(startButton);

function showError(message) {
  cancelAnimationFrame(raf);

  console.error(message);

  main.classList.remove('ready');

  status.hidden = false;
  status.querySelector('i').hidden = true;
  status.querySelector('span').textContent = message;
}

function updateAudio(elapsed) {
  const currentCycle = Math.floor(elapsed / duration);
  const cycleTime = elapsed % duration;

  if (currentCycle !== audioCycle) {
    audioCycle = currentCycle;

    audio.pause();
    audio.currentTime = audioStart;
    audio.volume = 1;

    audio.play().catch((error) => {
      console.error('Erro ao reiniciar áudio:', error);
    });
  }

  const fadeStart = duration - fadeDuration;

  if (cycleTime >= fadeStart) {
    const progress = Math.min(
      1,
      (cycleTime - fadeStart) / fadeDuration
    );

    const smooth = progress * progress * (3 - 2 * progress);

    audio.volume = Math.max(0, 1 - smooth);
  } else {
    audio.volume = 1;
  }

  if (cycleTime >= duration - 0.05) {
    audio.volume = 0;
    audio.pause();
  }
}

function paint(now) {
  if (!draw || !started) return;

  if (now - lastRender < frameInterval) return;

  lastRender = now;

  const elapsed = (now - startTime) / 1000;
  const time = elapsed % duration;

  updateAudio(elapsed);
  captions.update(elapsed);

  const pixelRatio = window.devicePixelRatio || 1;
  const quality = small ? 0.65 : 0.8;

  const width = Math.min(
    small ? 640 : 960,
    Math.max(480, canvas.clientWidth * pixelRatio * quality)
  );

  try {
    draw(time, width);
  } catch (error) {
    console.error(error);
    showError('Erro durante a renderização.');
  }
}

function animate(now) {
  paint(now);
  raf = requestAnimationFrame(animate);
}

function resize() {
  lastRender = 0;
}

function startExperience() {
  if (started || !draw) return;

  started = true;

  audioCycle = 0;
  audio.currentTime = audioStart;
  audio.volume = 1;

  const audioPromise = audio.play();

  startTime = performance.now();
  lastRender = 0;

  startButton.style.opacity = '0';

  setTimeout(() => {
    startButton.style.display = 'none';
  }, 1000);

  main.classList.add('ready');
  status.hidden = true;

  raf = requestAnimationFrame(animate);

  audioPromise.catch((error) => {
    console.error('Não foi possível reproduzir o áudio:', error);
  });
}

function checkReady() {
  if (!rendererReady || !audioReady) return;

  status.hidden = true;

  startButton.style.display = 'block';

  requestAnimationFrame(() => {
    startButton.style.opacity = '1';
  });
}

function prepare() {
  try {
    if (!canvas || !main || !status) {
      throw new Error('Elementos HTML não encontrados.');
    }

    renderer(canvas)
      .then((render) => {
        if (typeof render !== 'function') {
          throw new Error('Renderizador inválido.');
        }

        draw = render;
        rendererReady = true;

        checkReady();
      })
      .catch((error) => {
        console.error(error);
        showError(error.message || 'Falha ao iniciar o oceano.');
      });

    audio.addEventListener('loadedmetadata', () => {
      if (audio.duration < audioStart + duration) {
        showError('O arquivo de áudio é muito curto.');
        return;
      }

      audioReady = true;
      checkReady();
    }, { once: true });

    audio.addEventListener('error', () => {
      showError('Não foi possível carregar o áudio do oceano.');
    });

  } catch (error) {
    console.error(error);
    showError(error.message || 'Falha ao preparar o oceano.');
  }
}

startButton.addEventListener('click', startExperience);

canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  showError('Aguardando reconexão gráfica...');
});

canvas.addEventListener('webglcontextrestored', () => {
  location.reload();
});

window.addEventListener('resize', resize);

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && draw && started) {
    lastRender = 0;
  }
});

prepare();