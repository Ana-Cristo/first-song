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

// Botão de início
const startButton = document.createElement('button');

startButton.textContent = 'Entrar no oceano';

Object.assign(startButton.style, {
  position: 'fixed',
  left: '50%',
  top: '50%',
  transform: 'translate(-50%, -50%)',
  zIndex: '10',
  padding: '15px 34px',
  border: '1px solid rgba(177, 220, 235, 0.42)',
  borderRadius: '50px',
  background: 'linear-gradient(135deg, rgba(18, 70, 91, 0.82), rgba(2, 27, 45, 0.88))',
  color: 'rgba(235, 247, 250, 0.94)',
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontSize: '11px',
  fontWeight: '400',
  letterSpacing: '3px',
  textTransform: 'uppercase',
  cursor: 'pointer',
  backdropFilter: 'blur(12px)',
  WebkitBackdropFilter: 'blur(12px)',
  boxShadow: '0 0 18px rgba(83, 180, 211, 0.18), inset 0 0 14px rgba(143, 212, 231, 0.08)',
  opacity: '0',
  display: 'none',
  animation: 'oceanPulse 3s ease-in-out infinite',
  transition: 'opacity 1.5s ease, box-shadow 0.6s ease, border-color 0.6s ease'
});

// Animação do botão
const pulseStyle = document.createElement('style');

pulseStyle.textContent = `
  @keyframes oceanPulse {
    0%, 100% {
      transform: translate(-50%, -50%) scale(1);
      box-shadow:
        0 0 14px rgba(83, 180, 211, 0.16),
        inset 0 0 12px rgba(143, 212, 231, 0.06);
    }

    50% {
      transform: translate(-50%, -50%) scale(1.045);
      box-shadow:
        0 0 28px rgba(83, 180, 211, 0.34),
        0 0 55px rgba(83, 180, 211, 0.12),
        inset 0 0 18px rgba(143, 212, 231, 0.12);
    }
  }
`;

document.head.appendChild(pulseStyle);

startButton.addEventListener('mouseenter', () => {
  startButton.style.borderColor = 'rgba(190, 232, 245, 0.8)';
  startButton.style.boxShadow =
    '0 0 35px rgba(83, 190, 225, 0.42), 0 0 65px rgba(83, 190, 225, 0.15)';
});

startButton.addEventListener('mouseleave', () => {
  startButton.style.borderColor = 'rgba(177, 220, 235, 0.42)';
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