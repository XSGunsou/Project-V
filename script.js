// --- Background floating hearts ---
(function initBackgroundHearts() {
  const bg = document.querySelector(".heart-bg");
  const heartCount = 18;
  for (let i = 0; i < heartCount; i++) {
    const h = document.createElement("div");
    h.className = "bg-heart";
    h.textContent = "💜";
    const left = Math.random() * 100;
    const delay = Math.random() * 12;
    const duration = 18 + Math.random() * 14;
    h.style.left = left + "vw";
    h.style.bottom = -20 - Math.random() * 40 + "px";
    h.style.animationDuration = duration + "s";
    h.style.animationDelay = -delay + "s";
    bg.appendChild(h);
  }
})();

// --- Intro envelope screen ---
(function initIntroScreen() {
  const intro = document.getElementById("intro-screen");
  const main = document.getElementById("main-screen");
  if (!intro || !main) return;

  const clickTarget = intro.querySelector(".intro-inner");
  const open = () => {
    // Fade out intro, fade in main card
    intro.classList.add("hidden");
    main.classList.add("visible");
    document.dispatchEvent(new Event("introOpened"));
  };

  clickTarget.addEventListener("click", open);
})();

// --- Simple interactions (love note + answer button) ---
(function initLoveLogic() {
  const btnOpenNote = document.getElementById("btn-open-note");
  const note = document.getElementById("note");
  const btnAnswer = document.getElementById("btn-answer");
  const answerLabel = document.getElementById("answer-label");
  const dateTag = document.getElementById("date-tag");

  btnOpenNote.addEventListener("click", () => {
    const isVisible = note.classList.contains("visible");
    note.classList.toggle("visible");
    btnOpenNote.querySelector("span").textContent = isVisible
      ? "open love note"
      : "close love note";
  });

  let answered = false;
  btnAnswer.addEventListener("click", () => {
    if (!answered) {
      answered = true;
      answerLabel.textContent = "Already yours 💖";
      btnAnswer.style.borderColor = "rgba(255, 255, 255, 0.32)";
      btnAnswer.style.background = "rgba(50, 8, 80, 0.9)";
    } else {
      answered = false;
      answerLabel.textContent = "Yes, of course 💕";
      btnAnswer.style.borderColor = "rgba(255, 255, 255, 0.16)";
      btnAnswer.style.background = "rgba(7, 0, 15, 0.5)";
    }
  });

  // Set fixed date on the polaroid caption
  dateTag.textContent = "2025-11-29";
})();  
// --- Minimal audio player with visualizer ---
(function initMusicPlayer() {
  const audio = document.getElementById("bgm-audio");
  const playBtn = document.getElementById("btn-play-pause");
  const backBtn = document.getElementById("btn-back-10");
  const forwardBtn = document.getElementById("btn-forward-10");
  const volumeSlider = document.getElementById("volume-slider");
  const visualizerEl = document.getElementById("audio-visualizer");

  if (!audio || !playBtn || !backBtn || !forwardBtn || !volumeSlider || !visualizerEl) return;

   // SVG icons
  const icons = {
    play: `
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <polygon points="12,8 24,16 12,24" fill="currentColor" />
      </svg>
    `,
    pause: `
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <rect x="10" y="8" width="4" height="16" fill="currentColor" />
        <rect x="18" y="8" width="4" height="16" fill="currentColor" />
      </svg>
    `,
  };

  // Set initial icons
  playBtn.innerHTML = icons.play;

  // --- Build bars for visualizer ---
  const BAR_COUNT = 40;
  const bars = [];
  for (let i = 0; i < BAR_COUNT; i++) {
    const bar = document.createElement("div");
    bar.className = "audio-bar";
    visualizerEl.appendChild(bar);
    bars.push(bar);
  }

  // --- Web Audio API setup ---
  let audioCtx;
  let analyser;
  let dataArray;

  function ensureAudioContext() {
    if (audioCtx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    audioCtx = new AudioCtx();
    const source = audioCtx.createMediaElementSource(audio);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    const bufferLength = analyser.frequencyBinCount;
    dataArray = new Uint8Array(bufferLength);
    source.connect(analyser);
    analyser.connect(audioCtx.destination);
    renderVisualizer();
  }

  function renderVisualizer() {
    if (!analyser || !dataArray) return;
    analyser.getByteFrequencyData(dataArray);
    const step = Math.max(1, Math.floor(dataArray.length / (BAR_COUNT / 2)));
    const half = BAR_COUNT / 2;

    for (let i = 0; i < half; i++) {
      const v = dataArray[i * step] || 0;
      const base = 0.3 + (v / 255) * 0.9;
      const weight = 0.3 + 0.7 * (1 - i / half); // center tallest, edges smallest
      const scale = base * weight;

      const leftIndex = half - 1 - i;
      const rightIndex = half + i;

      const leftBar = bars[leftIndex];
      const rightBar = bars[rightIndex];

      leftBar.style.setProperty("--bar-scale", scale.toString());
      rightBar.style.setProperty("--bar-scale", scale.toString());

      const opacity = 0.5 + (v / 255) * 0.5;
      leftBar.style.opacity = opacity;
      rightBar.style.opacity = opacity;
    }

    requestAnimationFrame(renderVisualizer);
  }

  // --- Controls ---
  audio.volume = Number(volumeSlider.value) || 0.15;

  playBtn.addEventListener("click", () => {
    if (audio.paused) {
      try {
        ensureAudioContext();
        audio.play();
      } catch (err) {
        console.warn("Autoplay blocked until user interaction:", err);
      }
    } else {
      audio.pause();
    }
  });

  audio.addEventListener("play", () => {
    playBtn.innerHTML = icons.pause;
    playBtn.setAttribute("aria-label", "Pause");
  });

  audio.addEventListener("pause", () => {
    playBtn.innerHTML = icons.play;
    playBtn.setAttribute("aria-label", "Play");
  });

  backBtn.addEventListener("click", () => {
    if (!audio.duration) return;
    audio.currentTime = Math.max(0, audio.currentTime - 10);
  });

  forwardBtn.addEventListener("click", () => {
    if (!audio.duration) return;
    audio.currentTime = Math.min(audio.duration, audio.currentTime + 10);
  });

  volumeSlider.addEventListener("input", () => {
    audio.volume = Number(volumeSlider.value);
  });

  // Autoplay (with low volume) after intro "CLICK ME!"
  document.addEventListener("introOpened", () => {
    try {
      ensureAudioContext();
      audio.play();
    } catch (err) {
      console.warn("Autoplay blocked until user interaction:", err);
    }
  });
})();
