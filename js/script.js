const STATIONS = {
  bigfm: {
    name: '95 BIG FM',
    freqLabel: '95.0 FM • PUNE',
    shortFreq: '95.0',
    needlePos: '35%',
    url: 'https://radioindia.net/radio/sc-bb/icecast.audio'
  },
  mirchi: {
    name: 'MIRCHI LOVE',
    freqLabel: '104.2 FM • PUNE',
    shortFreq: '104.2',
    needlePos: '81%',
    url: 'https://drive.uber.radio/uber/bollywoodlove/icecast.audio'
  }
};

let currentStationKey = 'mirchi';
let isPlaying = false;
let isPrimaryTab = true;
let audioCtx = null;
let analyser = null;
let sourceNode = null;
let frequencyData = null;
let animationId = null;

const audioElement = document.getElementById('radio-stream');
const powerBtn = document.getElementById('power-btn');
const volumeSlider = document.getElementById('volume-slider');
const statusLed = document.getElementById('status-led');
const statusText = document.getElementById('status-text');
const stationNameEl = document.getElementById('station-name');
const stationFreqEl = document.getElementById('station-freq');
const tuningNeedle = document.getElementById('tuning-needle');
const presetButtons = document.querySelectorAll('.preset-btn');
const stationMarks = document.querySelectorAll('.station-mark');
const canvas = document.getElementById('visualizer');
const canvasCtx = canvas.getContext('2d');

const radioChannel = new BroadcastChannel('pune-retro-fm-tuner');

function showDuplicateTabNotice() {
  isPrimaryTab = false;
  stopStream();
  document.body.innerHTML = `
    <main class="radio-chassis" style="text-align: center; gap: 1rem;">
      <div class="brand-badge">
        <span class="brand-main">PUNE RETRO FM</span>
        <span class="brand-sub">95.0 BIG FM • 104.2 MIRCHI LOVE</span>
      </div>
      <p style="line-height: 1.5; color: #f5deb3;">
        This radio is already open in another browser tab.
      </p>
      <p style="font-size: 0.85rem; color: #b8a99a;">
        Switch to your existing tab to avoid playing two streams at once, or take over playback here.
      </p>
      <button type="button" id="takeover-btn" class="retro-btn">
        USE THIS TAB INSTEAD
      </button>
    </main>
  `;

  document.getElementById('takeover-btn').addEventListener('click', () => {
    radioChannel.postMessage({ type: 'TAKEOVER' });
    window.location.reload();
  });
}

radioChannel.addEventListener('message', (event) => {
  const { type } = event.data || {};
  if (type === 'PING' && isPrimaryTab) {
    radioChannel.postMessage({ type: 'PONG' });
  } else if (type === 'PONG' && isPrimaryTab) {
    window.close();
    showDuplicateTabNotice();
  } else if (type === 'TAKEOVER' && isPrimaryTab) {
    showDuplicateTabNotice();
  }
});

radioChannel.postMessage({ type: 'PING' });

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
  try {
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
  } catch (err) {
    console.warn('Visualizer could not hook stream:', err);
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
  if (!isPlaying) {
    drawIdleScale();
    return;
  }

  const { width, height } = canvas;
  canvasCtx.clearRect(0, 0, width, height);

  const barCount = 32;
  const gap = 3;
  const barWidth = Math.max(2, (width - gap * (barCount - 1)) / barCount);

  if (analyser && frequencyData) {
    analyser.getByteFrequencyData(frequencyData);
  }

  const step = frequencyData ? Math.max(1, Math.floor(frequencyData.length / barCount)) : 1;
  const now = performance.now() * 0.006;

  for (let i = 0; i < barCount; i++) {
    let normalized;
    if (analyser && frequencyData) {
      normalized = (frequencyData[i * step] || 0) / 255;
    } else {
      normalized = 0.25 + 0.55 * Math.abs(Math.sin(now + i * 0.35));
    }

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
  const station = STATIONS[currentStationKey];
  setStatus('buffering', 'TUNING...');
  initAudioVisualizer();

  if (audioElement.src !== station.url) {
    audioElement.src = station.url;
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

function selectStation(key) {
  const station = STATIONS[key];
  if (!station) return;

  currentStationKey = key;
  stationNameEl.textContent = station.name;
  stationFreqEl.textContent = station.freqLabel;
  tuningNeedle.style.left = station.needlePos;

  presetButtons.forEach((btn) => {
    btn.classList.toggle('active-preset', btn.dataset.station === key);
  });

  stationMarks.forEach((mark) => {
    mark.classList.toggle('active-freq', mark.dataset.station === key);
  });

  if (isPlaying) {
    startStream();
  }
}

function handleVolumeChange() {
  audioElement.volume = Number(volumeSlider.value);
}

audioElement.addEventListener('playing', () => {
  const station = STATIONS[currentStationKey];
  syncButtonState(true);
  setStatus('active', `ON AIR • ${station.shortFreq}`);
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

presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => selectStation(btn.dataset.station));
});

audioElement.volume = Number(volumeSlider.value);
drawIdleScale();
powerBtn.addEventListener('click', togglePlayback);
volumeSlider.addEventListener('input', handleVolumeChange);