const root = document.documentElement;
const intro = document.getElementById('cosmic-intro');

if (intro && root.dataset.intro === 'play') {
  import('./cosmic-intro.js')
    .then(({ playCosmicIntro }) => playCosmicIntro(intro))
    .catch((error) => {
      console.error('The cinematic intro could not load; using its lightweight fallback.', error);
      return playFallback(intro);
    })
    .then(loadPortfolioScene);
} else {
  intro?.remove();
  loadPortfolioScene();
}

function playFallback(intro) {
  intro.classList.add('is-fallback');
  return new Promise((resolve) => {
    window.setTimeout(() => {
      intro.classList.add('is-complete');
      window.setTimeout(() => {
        intro.remove();
        resolve();
      }, 700);
    }, 4200);
  });
}

function loadPortfolioScene() {
  return import('./three-scene.js').catch((error) => {
    document.body.classList.add('space-fallback');
    console.error('The portfolio 3D background could not be loaded.', error);
  });
}
