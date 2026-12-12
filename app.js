/* ==========================================================================
   Panasonic KAIROS — Minimalist Fullscreen Presentation Engine
   Keyboard: ArrowRight / Space / PageDown (Next), ArrowLeft / PageUp (Prev),
             1-6 (Jump), F (Fullscreen), Home / End
   ========================================================================== */

(() => {
  'use strict';

  const STAGE_W = 1920;
  const STAGE_H = 1080;

  const stage = document.getElementById('stage');
  const slides = Array.from(document.querySelectorAll('.slide'));
  const totalSlides = slides.length;
  const curSlideEl = document.getElementById('cur-slide');
  const progressFill = document.getElementById('progress-fill');

  let currentIndex = 0;

  /* ------------------------------------------------------------------------
     1. EXACT 16:9 STAGE SCALING
     ------------------------------------------------------------------------ */
  function scaleStage() {
    const scale = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
    stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
  }

  window.addEventListener('resize', scaleStage);
  scaleStage();

  /* ------------------------------------------------------------------------
     2. FULLSCREEN SLIDE NAVIGATION
     ------------------------------------------------------------------------ */
  function goToSlide(nextIdx, updateHash = true) {
    if (nextIdx < 0 || nextIdx >= totalSlides) return;
    const prevIdx = currentIndex;
    currentIndex = nextIdx;

    slides.forEach((slide, i) => {
      slide.classList.remove('active', 'prev-out');
      if (i === currentIndex) {
        slide.classList.add('active');
      } else if (i < currentIndex || (i === prevIdx && nextIdx > prevIdx)) {
        slide.classList.add('prev-out');
      }
    });

    curSlideEl.textContent = String(currentIndex + 1).padStart(2, '0');
    progressFill.style.width = `${((currentIndex + 1) / totalSlides) * 100}%`;

    if (updateHash) {
      history.replaceState(null, '', `#slide-${currentIndex + 1}`);
    }
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  document.addEventListener('keydown', (e) => {
    if (document.activeElement && document.activeElement.isContentEditable) {
      if (e.key === 'Escape') document.activeElement.blur();
      return;
    }

    switch (e.key) {
      case 'ArrowRight':
      case 'PageDown':
      case ' ':
      case 'Enter':
        e.preventDefault();
        goToSlide(currentIndex + 1);
        break;
      case 'ArrowLeft':
      case 'PageUp':
      case 'Backspace':
        e.preventDefault();
        goToSlide(currentIndex - 1);
        break;
      case 'Home':
        e.preventDefault();
        goToSlide(0);
        break;
      case 'End':
        e.preventDefault();
        goToSlide(totalSlides - 1);
        break;
      case 'f':
      case 'F':
        e.preventDefault();
        toggleFullscreen();
        break;
      default:
        if (/^[1-5]$/.test(e.key)) {
          goToSlide(Number(e.key) - 1);
        }
    }
  });

  // Click on left/right edge or swipe for effortless presenting
  let touchStartX = 0;
  stage.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });

  stage.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 60) {
      goToSlide(dx < 0 ? currentIndex + 1 : currentIndex - 1);
    }
  }, { passive: true });

  // Hash init
  const initialHash = window.location.hash.match(/^#slide-(\d+)$/);
  if (initialHash) {
    goToSlide(Math.max(0, Math.min(totalSlides - 1, Number(initialHash[1]) - 1)), false);
  } else {
    goToSlide(0, false);
  }

  /* ------------------------------------------------------------------------
     3. EDITABLE PRESENTER NAME / COURSE (SAVED LOCALLY)
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.editable-field').forEach((el) => {
    const key = `kairos_min_${el.dataset.storageKey}`;
    try {
      const saved = localStorage.getItem(key);
      if (saved) el.textContent = saved;
      el.addEventListener('input', () => {
        localStorage.setItem(key, el.textContent.trim());
      });
    } catch (_) {}
  });

  /* ------------------------------------------------------------------------
     4. SUBTLE DARK MINIMALIST BACKGROUND LOOP (MONOCHROME GRID + RED PULSE)
     ------------------------------------------------------------------------ */
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas.getContext('2d');
  const GRID = 80;
  let pulses = [];

  function initCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = window.innerWidth;
    const h = window.innerHeight;

    pulses = Array.from({ length: 8 }, (_, idx) => {
      const horiz = idx % 2 === 0;
      const isRed = idx < 3;
      return horiz
        ? {
            horiz: true,
            x: Math.random() * w,
            y: Math.floor(Math.random() * Math.ceil(h / GRID)) * GRID,
            speed: (0.65 + Math.random() * 0.7) * (idx % 4 === 0 ? 1 : -1),
            len: 90 + Math.random() * 90,
            color: isRed ? 'rgba(229, 25, 55, 0.55)' : 'rgba(255, 255, 255, 0.14)'
          }
        : {
            horiz: false,
            x: Math.floor(Math.random() * Math.ceil(w / GRID)) * GRID,
            y: Math.random() * h,
            speed: (0.55 + Math.random() * 0.6) * (idx % 4 === 1 ? 1 : -1),
            len: 80 + Math.random() * 80,
            color: isRed ? 'rgba(229, 25, 55, 0.45)' : 'rgba(255, 255, 255, 0.12)'
          };
    });
  }

  function renderLoop() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    // Fine subtle architectural grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= w; x += GRID) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = 0; y <= h; y += GRID) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Subtle crisp signal lines (zero blur/glow)
    pulses.forEach((p) => {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (p.horiz) {
        p.x += p.speed;
        if (p.x > w + p.len) p.x = -p.len;
        if (p.x < -p.len) p.x = w + p.len;
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - Math.sign(p.speed) * p.len, p.y);
      } else {
        p.y += p.speed;
        if (p.y > h + p.len) p.y = -p.len;
        if (p.y < -p.len) p.y = h + p.len;
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x, p.y - Math.sign(p.speed) * p.len);
      }
      ctx.stroke();
    });

    requestAnimationFrame(renderLoop);
  }

  window.addEventListener('resize', initCanvas);
  initCanvas();
  renderLoop();
})();
