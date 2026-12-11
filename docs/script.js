/**
 * Voice Clone landing page interactions
 * - Mobile nav
 * - Interactive demo preview (modes, waveform animation, mock generate)
 * - Quick-start code tabs + copy
 */
(() => {
  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));

  // ---------- Mobile nav ----------
  const menuToggle = $('#menuToggle');
  const navLinks = $('#navLinks');
  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    // Close menu when a link is clicked
    $$('#navLinks a').forEach(a => {
      a.addEventListener('click', () => {
        navLinks.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!navLinks.classList.contains('open')) return;
      if (menuToggle.contains(e.target) || navLinks.contains(e.target)) return;
      navLinks.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    });
  }

  // ---------- Demo mode data ----------
  const MODES = {
    design: {
      kicker: 'Mode 01',
      title: 'Voice Design',
      desc: 'Describe the voice you want and let Voice Clone bring it to life.',
      ref: 'Not required',
      control: '“A warm young female voice, calm and friendly, natural pace.”',
      text: '“Hello! This is Voice Clone — realistic speech, made simple.”',
      prompt: 'A warm young female voice, calm and friendly, natural pace.',
      previewText: 'Hello! This is Voice Clone — realistic speech, made simple.',
      playerSub: 'Voice Design · warm & natural',
      code: `from voiceclone import VoiceClone
import soundfile as sf

model = VoiceClone.from_pretrained("/path/to/model")

wav = model.generate(
    text="(A warm young female voice, calm and friendly) "
         "Hello! This is Voice Clone.",
)
sf.write("out.wav", wav, model.tts_model.sample_rate)`
    },
    clone: {
      kicker: 'Mode 02',
      title: 'Voice Cloning',
      desc: 'Use a short reference clip to generate new speech in the same voice.',
      ref: 'reference.wav (short voice sample)',
      control: 'Optional — guide emotion, pace, or style',
      text: '“This is a cloned voice generated with Voice Clone.”',
      prompt: 'Optional: “Slightly faster, cheerful tone.”',
      previewText: 'This is a cloned voice generated with Voice Clone.',
      playerSub: 'Voice Cloning · reference matched',
      code: `from voiceclone import VoiceClone
import soundfile as sf

model = VoiceClone.from_pretrained("/path/to/model")

wav = model.generate(
    text="This is a cloned voice generated with Voice Clone.",
    reference_wav_path="reference.wav",
)
sf.write("clone.wav", wav, model.tts_model.sample_rate)`
    },
    ultimate: {
      kicker: 'Mode 03',
      title: 'Ultimate Cloning',
      desc: 'Provide reference audio + its transcript for the most faithful, nuance-preserving result.',
      ref: 'reference.wav + transcript',
      control: 'Disabled in this mode (audio continuation)',
      text: '“This is the next sentence, continuing in the same voice.”',
      prompt: 'Transcript-guided continuation (most faithful)',
      previewText: 'This is the next sentence, continuing in the same voice.',
      playerSub: 'Ultimate Cloning · nuance preserved',
      code: `from voiceclone import VoiceClone
import soundfile as sf

model = VoiceClone.from_pretrained("/path/to/model")

wav = model.generate(
    text="This is the next sentence, continuing in the same voice.",
    prompt_wav_path="reference.wav",
    prompt_text="Transcript of the reference audio.",
    reference_wav_path="reference.wav",
)
sf.write("ultimate.wav", wav, model.tts_model.sample_rate)`
    }
  };

  let currentMode = 'design';

  function applyMode(mode) {
    const data = MODES[mode];
    if (!data) return;
    currentMode = mode;

    // Tabs (hero card)
    $$('.mode-tab').forEach(btn => {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    // List items (demo section)
    $$('.mode-item').forEach(btn => {
      const active = btn.dataset.mode === mode;
      btn.classList.toggle('active', active);
    });

    // Hero card fields
    const promptEl = $('#previewPrompt');
    const textEl = $('#previewText');
    const subEl = $('#playerSub');
    if (promptEl) promptEl.textContent = data.prompt;
    if (textEl) textEl.textContent = data.previewText;
    if (subEl) subEl.textContent = data.playerSub;

    // Demo panel
    setText('#demoKicker', data.kicker);
    setText('#demoTitle', data.title);
    setText('#demoDesc', data.desc);
    setText('#demoRef', data.ref);
    setText('#demoControl', data.control);
    setText('#demoText', data.text);
    setText('#demoCode', data.code);

    // Refresh waveform shape for variety
    seedWaveform(mode);
  }

  function setText(sel, value) {
    const el = $(sel);
    if (el) el.textContent = value;
  }

  // Wire mode buttons
  $$('.mode-tab, .mode-item').forEach(btn => {
    btn.addEventListener('click', () => applyMode(btn.dataset.mode));
  });

  // ---------- Waveform ----------
  const waveform = $('#waveform');
  const BAR_COUNT = 48;

  function seededRandom(seedStr) {
    // simple deterministic hash -> [0,1)
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return () => {
      h += 0x6d2b79f5;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function buildWaveform() {
    if (!waveform) return;
    waveform.innerHTML = '';
    for (let i = 0; i < BAR_COUNT; i++) {
      const bar = document.createElement('span');
      bar.className = 'wave-bar';
      waveform.appendChild(bar);
    }
  }

  function seedWaveform(mode) {
    if (!waveform) return;
    const bars = $$('.wave-bar', waveform);
    const rand = seededRandom(mode + '|voice-clone');
    bars.forEach((bar, i) => {
      // envelope: quieter at edges, louder in middle
      const pos = i / (BAR_COUNT - 1);
      const envelope = 0.35 + 0.65 * Math.sin(Math.PI * pos);
      const n = 0.25 + rand() * 0.75;
      const height = Math.max(0.12, Math.min(1, envelope * n));
      bar.style.height = (height * 100).toFixed(1) + '%';
      bar.style.animationDelay = (i * 0.03).toFixed(2) + 's';
      bar.style.animationDuration = (0.7 + rand() * 0.5).toFixed(2) + 's';
    });
  }

  // ---------- Play / mock generate ----------
  const playBtn = $('#playBtn');
  const generateMock = $('#generateMock');
  const waveTime = $('.wave-time');
  let playing = false;
  let timer = null;
  let elapsed = 0;
  const DURATION = 4; // seconds (visual demo)

  function formatTime(s) {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
  }
  function renderTime() {
    if (waveTime) waveTime.textContent = `${formatTime(elapsed)} / ${formatTime(DURATION)}`;
  }
  function stopPlayback(reset) {
    playing = false;
    if (timer) { clearInterval(timer); timer = null; }
    if (playBtn) {
      playBtn.classList.remove('playing');
      playBtn.setAttribute('aria-pressed', 'false');
      playBtn.setAttribute('aria-label', 'Play demo');
    }
    if (waveform) waveform.classList.remove('playing');
    if (reset) { elapsed = 0; renderTime(); }
  }
  function startPlayback() {
    if (playing) return;
    // If finished, restart
    if (elapsed >= DURATION) elapsed = 0;
    playing = true;
    if (playBtn) {
      playBtn.classList.add('playing');
      playBtn.setAttribute('aria-pressed', 'true');
      playBtn.setAttribute('aria-label', 'Pause demo');
    }
    if (waveform) waveform.classList.add('playing');
    const start = performance.now() - elapsed * 1000;
    timer = setInterval(() => {
      elapsed = Math.min(DURATION, (performance.now() - start) / 1000);
      renderTime();
      if (elapsed >= DURATION) {
        stopPlayback(false); // keep at end
      }
    }, 100);
  }

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      if (playing) stopPlayback(false);
      else startPlayback();
    });
  }

  if (generateMock) {
    generateMock.addEventListener('click', () => {
      if (generateMock.classList.contains('loading')) return;
      generateMock.classList.add('loading');
      stopPlayback(true);
      // Simulate a short "generation"
      setTimeout(() => {
        generateMock.classList.remove('loading');
        seedWaveform(currentMode + ':' + Date.now()); // vary bars a bit
        startPlayback();
      }, 900);
    });
  }

  // ---------- Quick start code tabs + copy ----------
  const CODE = {
    install: `git clone https://github.com/CROGNIZANT/voice-clone.git
cd voice-clone
pip install -e .

# download a compatible model (example: VoxCPM2)
pip install huggingface_hub
huggingface-cli download openbmb/VoxCPM2 --local-dir ./models/VoxCPM2`,
    python: `from voiceclone import VoiceClone
import soundfile as sf

model = VoiceClone.from_pretrained("./models/VoxCPM2")

wav = model.generate(
    text="Hello! This is Voice Clone.",
    cfg_value=2.0,
    inference_timesteps=10,
)
sf.write("out.wav", wav, model.tts_model.sample_rate)`,
    web: `# launch the Gradio web demo
python app.py --model-id ./models/VoxCPM2 --port 7860

# then open in your browser:
# http://localhost:7860`
  };

  let currentCodeTab = 'install';
  const quickCode = $('#quickCode');
  const copyBtn = $('#copyCodeBtn');

  function applyCodeTab(tab) {
    if (!CODE[tab]) return;
    currentCodeTab = tab;
    $$('.code-tab').forEach(b => b.classList.toggle('active', b.dataset.codetab === tab));
    if (quickCode) quickCode.textContent = CODE[tab];
  }

  $$('.code-tab').forEach(btn => {
    btn.addEventListener('click', () => applyCodeTab(btn.dataset.codetab));
  });

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    // Fallback
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const text = CODE[currentCodeTab] || '';
      try {
        await copyText(text);
        copyBtn.classList.add('copied');
        const label = copyBtn.querySelector('span');
        if (label) label.textContent = 'Copied!';
        setTimeout(() => {
          copyBtn.classList.remove('copied');
          if (label) label.textContent = 'Copy';
        }, 1600);
      } catch (_) {
        const label = copyBtn.querySelector('span');
        if (label) label.textContent = 'Failed';
        setTimeout(() => { if (label) label.textContent = 'Copy'; }, 1600);
      }
    });
  }

  // ---------- Footer year ----------
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  // ---------- Init ----------
  buildWaveform();
  applyMode('design');
  applyCodeTab('install');
  renderTime();
})();
