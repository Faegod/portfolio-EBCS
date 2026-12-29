const menu = document.querySelector('.menu');
const links = document.querySelector('#links');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function toggleMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
  links.classList.toggle('open',open);
  if (open) links.querySelector('a').focus();
}
menu.addEventListener('click', () => toggleMenu(!links.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && links.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin',event => {
  if (!links.contains(event.target) && !menu.contains(event.target)) toggleMenu(false);
});

// As cenas 3D rodam em loop sem parar, mesmo com as animações do sistema desligadas.
// Só o botão de pausa, a economia de dados ou a saída da tela interrompem.
function setupScene(area) {
  const video = area.querySelector('.lan-video');
  const toggle = area.querySelector('.lan-toggle');
  const name = toggle.dataset.nome;
  if (!('IntersectionObserver' in window)) return;

  let inView = false;
  let manualChoice = null;
  // Religa o vídeo que o navegador pausou por conta própria.
  const guard = setInterval(() => syncPlayback(), 1000);
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncPlayback();
  }, {rootMargin:'50% 0px'});

  function updateControl() {
    toggle.classList.toggle('playing', !video.paused);
    toggle.setAttribute('aria-label', video.paused
      ? 'Reproduzir ' + name
      : 'Pausar ' + name);
  }

  function syncPlayback() {
    const wantsMotion = manualChoice ?? !navigator.connection?.saveData;
    if (!inView || document.hidden || !wantsMotion) {
      video.pause();
    } else if (video.paused) {
      // Se o navegador recusar agora, a próxima conferência ou o próximo toque tentam de novo.
      video.play().catch(updateControl);
    }
  }

  function showPoster() {
    observer.disconnect();
    document.removeEventListener('visibilitychange', syncPlayback);
    document.removeEventListener('pointerdown', syncPlayback);
    clearInterval(guard);
    toggle.hidden = true;
    const poster = new Image(video.width, video.height);
    poster.className = 'lan-video';
    poster.alt = '';
    poster.src = video.poster;
    video.replaceWith(poster);
  }

  if (video.error) return showPoster();
  video.addEventListener('error', showPoster, {once:true});
  video.addEventListener('play', updateControl);
  video.addEventListener('pause', updateControl);
  toggle.addEventListener('click', () => {
    manualChoice = video.paused;
    syncPlayback();
  });
  document.addEventListener('visibilitychange', syncPlayback);
  document.addEventListener('pointerdown', syncPlayback);
  toggle.hidden = false;
  observer.observe(video);
}
document.querySelectorAll('.lan-art').forEach(setupScene);

// Revelar ao entrar sem esconder conteúdo quando o script não carregar.
if ('IntersectionObserver' in window && 'animate' in Element.prototype) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveal.unobserve(entry.target);
      if (reduced.matches) continue;
      const timing = {duration:750,easing:'cubic-bezier(.2,.7,.2,1)'};
      entry.target.animate([{opacity:0,translate:'0 24px'},{opacity:1,translate:'0 0'}],timing);
    }
  }, {threshold:.12});
  document.querySelectorAll('.reveal,.mix-heading').forEach(element => reveal.observe(element));
}

const scene = document.querySelector('.scene img');
let pending = false;
function updateHeroPosition() {
  if (scrollY <= innerHeight) {
    scene.style.translate = reduced.matches || innerWidth <= 740 ? 'none' : '0 '+Math.max(0,scrollY * .12)+'px';
  }
  pending = false;
}
function scheduleUpdate() {
  if (!pending) requestAnimationFrame(updateHeroPosition);
  pending = true;
}
window.addEventListener('scroll',scheduleUpdate,{passive:true});
window.addEventListener('resize',scheduleUpdate);
reduced.addEventListener('change',scheduleUpdate);
updateHeroPosition();
