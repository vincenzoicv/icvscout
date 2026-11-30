import { gsap } from 'gsap';

const hero = document.querySelector('#immersiveHero');
if (hero) setupHero(hero);

function setupHero(hero) {
  const signature = hero.querySelector('.vince-signature em');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  let entrance;
  let frame = 0;

  const finishEntrance = () => {
    hero.classList.remove('is-entering');
    entrance = undefined;
  };

  if (!reduced.matches) {
    hero.classList.add('is-entering');
    entrance = gsap.timeline({
      defaults: { ease: 'power3.out' },
      onComplete: finishEntrance,
    });
    const reveal = (selector, from, duration, position, to = {}) => {
      entrance.fromTo(hero.querySelectorAll(selector), from, {
        opacity: 1, y: 0, duration, ...to, clearProps: 'opacity,transform,clipPath',
        immediateRender: true,
      }, position);
    };

    entrance.addLabel('season', 0).addLabel('wordmark', 0.22).addLabel('copy', 0.72);
    reveal('.hero-tag', { opacity: 0, clipPath: 'inset(0 50% 0 50%)' }, 0.56, 'season', {
      clipPath: 'inset(0 0% 0 0%)',
    });
    reveal('.vince-top b', { opacity: 0, yPercent: 105 }, 0.62, 'wordmark', {
      yPercent: 0, stagger: 0.07,
    });
    reveal('.vince-signature', { opacity: 0, clipPath: 'inset(0 100% 0 0)' }, 0.61, 'wordmark+=0.17', {
      clipPath: 'inset(0 0% 0 0)',
    });
    reveal('.hero-desc > span', { opacity: 0, yPercent: 110 }, 0.52, 'copy', { yPercent: 0 });
    reveal('.manifesto', { opacity: 0, y: 5 }, 0.38, 'copy+=0.39');
    entrance.fromTo(hero.querySelector('.manifesto-line'), { scaleX: 0 }, {
      scaleX: 1, duration: 0.55, clearProps: 'transform', immediateRender: true,
    }, 'copy+=0.52');
  }

  const reset = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    signature.style.removeProperty('background-image');
  };
  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    entrance?.revert();
    finishEntrance();
    reset();
  });
  hero.addEventListener('pointermove', event => {
    if (reduced.matches || !fine.matches || frame) return;
    const x = event.clientX;
    frame = requestAnimationFrame(() => {
      const bounds = hero.getBoundingClientRect();
      const position = Math.max(20, Math.min(80, (x - bounds.left) / bounds.width * 100));
      signature.style.backgroundImage = `linear-gradient(115deg,#c4962a 10%,#edc768 ${position - 16}%,#fff0c4 ${position}%,#e8b84b ${position + 16}%,#bd8c28 90%)`;
      frame = 0;
    });
  }, { passive: true });
  hero.addEventListener('pointerleave', reset);
}
