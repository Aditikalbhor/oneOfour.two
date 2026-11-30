const STREAM_URL = 'https://drive.uber.radio/uber/bollywoodlove/icecast.audio';

const audioElement = document.getElementById('radio-stream');
const powerBtn = document.getElementById('power-btn');
const volumeSlider = document.getElementById('volume-slider');
const statusLed = document.getElementById('status-led');
const statusText = document.getElementById('status-text');
const canvas = document.getElementById('visualizer');
const canvasCtx = canvas.getContext('2d');

let isPlaying = false;
let audioCtx = null;
let analyser = null;
let sourceNode = null;
let frequencyData = null;
let animationId = null;

function setStatus(state, label) {
  statusLed.classList.remove('active', 'buffering');
  if (state === 'active' || state === 'buffering') {
    statusLed.classList.add(state);
  }
  statusText.textContent = label;
}

function syncButtonState(playing) {
  isPlaying = playing;
  powerBtn.classList.toggle('is-playing', playing);
  powerBtn.setAttribute('aria-pressed', String(playing));
}

function initAudioVisualizer() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
  }

  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  if (!sourceNode) {
    sourceNode = audioCtx.createMediaElementSource(audioElement);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.82;

    sourceNode.connect(analyser);
    analyser.connect(audioCtx.destination);

    frequencyData = new Uint8Array(analyser.frequencyBinCount);
  }
}

function drawIdleScale() {
  const { width, height } = canvas;
  canvasCtx.clearRect(0, 0, width, height);

  const barCount = 32;
  const gap = 3;
  const barWidth = Math.max(2, (width - gap * (barCount - 1)) / barCount);

  for (let i = 0; i < barCount; i++) {
    const x = i * (barWidth + gap);
    const barHeight = 4;
    const y = height - barHeight;
    canvasCtx.fillStyle = 'rgba(255, 179, 71, 0.22)';
    canvasCtx.fillRect(x, y, barWidth, barHeight);
  }
}

function renderVisualizer() {
  if (!isPlaying || !analyser || !frequencyData) {
    drawIdleScale();
    return;
  }

  analyser.getByteFrequencyData(frequencyData);

  const { width, height } = canvas;
  canvasCtx.clearRect(0, 0, width, height);

  const barCount = 32;
  const step = Math.max(1, Math.floor(frequencyData.length / barCount));
  const gap = 3;
  const barWidth = Math.max(2, (width - gap * (barCount - 1)) / barCount);

  for (let i = 0; i < barCount; i++) {
    const binValue = frequencyData[i * step] || 0;
    const normalized = binValue / 255;
    const barHeight = Math.max(4, Math.round(normalized * (height - 6)));
    const x = i * (barWidth + gap);
    const y = height - barHeight;

    const gradient = canvasCtx.createLinearGradient(0, height, 0, 0);
    gradient.addColorStop(0, '#c86d19');
    gradient.addColorStop(0.65, '#ffb347');
    gradient.addColorStop(1, '#ffe5a3');

    canvasCtx.fillStyle = gradient;
    canvasCtx.fillRect(x, y, barWidth, barHeight);
  }

  animationId = requestAnimationFrame(renderVisualizer);
}

function startVisualizerLoop() {
  if (animationId) {
    cancelAnimationFrame(animationId);
  }
  renderVisualizer();
}

function stopVisualizerLoop() {
  if (animationId) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }
  drawIdleScale();
}

async function startStream() {
  setStatus('buffering', 'TUNING...');
  initAudioVisualizer();

  if (audioElement.src !== STREAM_URL) {
    audioElement.src = STREAM_URL;
  }
  audioElement.load();

  try {
    await audioElement.play();
  } catch (err) {
    syncButtonState(false);
    stopVisualizerLoop();
    setStatus('standby', 'SIGNAL ERROR');
    console.error('Playback failed:', err);
  }
}

function stopStream() {
  audioElement.pause();
  syncButtonState(false);
  stopVisualizerLoop();
  setStatus('standby', 'STANDBY');
}

function togglePlayback() {
  if (isPlaying) {
    stopStream();
  } else {
    startStream();
  }
}

function handleVolumeChange() {
  audioElement.volume = Number(volumeSlider.value);
}

audioElement.addEventListener('playing', () => {
  syncButtonState(true);
  setStatus('active', 'ON AIR • 104.2');
  startVisualizerLoop();
});

audioElement.addEventListener('waiting', () => {
  if (isPlaying) {
    setStatus('buffering', 'BUFFERING');
  }
});

audioElement.addEventListener('pause', () => {
  if (!isPlaying) {
    stopVisualizerLoop();
    setStatus('standby', 'STANDBY');
  }
});

audioElement.addEventListener('error', () => {
  syncButtonState(false);
  stopVisualizerLoop();
  setStatus('standby', 'STREAM OFFLINE');
});

audioElement.volume = Number(volumeSlider.value);
drawIdleScale();
powerBtn.addEventListener('click', togglePlayback);
volumeSlider.addEventListener('input', handleVolumeChange);