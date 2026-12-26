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

// Legendas e Easter egg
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
  padding: '16px 32px',
  border: '1px solid rgba(255,255,255,0.45)',
  borderRadius: '40px',
  background: 'rgba(0, 25, 42, 0.75)',
  color: '#fff',
  fontSize: '14px',
  letterSpacing: '2px',
  textTransform: 'uppercase',
  cursor: 'pointer',
  backdropFilter: 'blur(12px)',
  opacity: '0',
  transition: 'opacity 1s ease',
  display: 'none'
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