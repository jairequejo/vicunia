const video = document.querySelector('[data-mascot-video]');
const still = document.querySelector('[data-mascot-still]');
const animation = document.querySelector('[data-mascot-animation]');
const toggle = document.querySelector('[data-mascot-toggle]');

if (video && still && animation && toggle) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let inView = false;
  let userChoice = null;
  let useImage = !video.canPlayType('video/webm; codecs="vp9"');
  let revision = 0;
  let timeout;
  const wantsMotion = () => userChoice ?? !reducedMotion.matches;
  const shouldPlay = () => inView && wantsMotion() && !document.hidden;

  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  toggle.hidden = false;

  const updateButton = () => {
    toggle.textContent = wantsMotion() ? 'Pausar saludo' : 'Reproducir saludo';
    toggle.setAttribute('aria-pressed', String(wantsMotion()));
  };

  const showStill = () => {
    video.pause();
    video.hidden = true;
    animation.hidden = true;
    animation.removeAttribute('src');
    still.hidden = false;
  };

  const showAnimatedImage = async (currentRevision) => {
    if (currentRevision !== revision || !shouldPlay()) return;
    video.pause();
    if (!animation.getAttribute('src')) animation.src = animation.dataset.src;
    try {
      await animation.decode();
      if (currentRevision !== revision || !shouldPlay()) return;
      video.hidden = true;
      animation.hidden = false;
      still.hidden = true;
    } catch {
      if (currentRevision !== revision) return;
      userChoice = false;
      showStill();
      updateButton();
    }
  };

  const update = async () => {
    const currentRevision = ++revision;
    clearTimeout(timeout);
    updateButton();
    if (!shouldPlay()) {
      showStill();
      return;
    }
    if (useImage) {
      await showAnimatedImage(currentRevision);
      return;
    }
    if (!video.getAttribute('src')) video.src = video.dataset.src;
    // Some browsers reject automatic playback while the video is hidden.
    video.hidden = false;
    animation.hidden = true;
    still.hidden = true;
    timeout = setTimeout(() => {
      if (currentRevision === revision && shouldPlay() && (video.paused || video.readyState < 2)) {
        useImage = true;
        showAnimatedImage(currentRevision);
      }
    }, 4000);
    try {
      await video.play();
      if (currentRevision === revision) clearTimeout(timeout);
    } catch {
      if (currentRevision !== revision || !shouldPlay()) return;
      clearTimeout(timeout);
      useImage = true;
      await showAnimatedImage(currentRevision);
    }
  };

  toggle.addEventListener('click', () => {
    userChoice = !wantsMotion();
    update();
  });
  video.addEventListener('error', () => { useImage = true; update(); });
  reducedMotion.addEventListener('change', () => { userChoice = null; update(); });
  document.addEventListener('visibilitychange', update);

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    }, { rootMargin: '80px' });
    observer.observe(video.parentElement);
  } else {
    inView = true;
    update();
  }
  updateButton();
}
