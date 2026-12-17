const video = document.querySelector('[data-mascot-video]');
const still = document.querySelector('[data-mascot-still]');

if (video && still) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let inView = false;
  let failed = false;
  const shouldPlay = () => inView && !reducedMotion.matches && !document.hidden && !failed;

  const showStill = () => {
    video.pause();
    video.hidden = true;
    still.hidden = false;
  };

  const update = () => {
    if (!shouldPlay()) {
      showStill();
      return;
    }
    if (!video.getAttribute('src')) video.src = video.dataset.src;
    video.play().then(() => {
      if (shouldPlay()) {
        video.hidden = false;
        still.hidden = true;
      }
    }).catch((error) => {
      if (error.name !== 'AbortError') failed = true;
      showStill();
    });
  };

  video.addEventListener('error', () => { failed = true; showStill(); });
  reducedMotion.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    }, { rootMargin: '80px' });
    observer.observe(video.parentElement);
  }
}
