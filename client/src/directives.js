// Directives d'animation légères, sans librairie. Toutes respectent le réglage
// « réduire les animations » (classe .mouvement-reduit sur <html>, posée par le store
// des réglages à partir du réglage du musée ET de prefers-reduced-motion).

const mouvementReduit = () =>
  document.documentElement.classList.contains('mouvement-reduit') ||
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// v-incline : inclinaison 3D douce de l'élément qui suit la souris (±7°) avec léger reflet.
// Ignoré pour le tactile et le clavier.
export const incline = {
  mounted(el) {
    let raf = 0;
    const MAX = 7;
    const surMouvement = (e) => {
      if (e.pointerType !== 'mouse' || mouvementReduit()) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(800px) rotateX(${(-y * MAX).toFixed(2)}deg) rotateY(${(x * MAX).toFixed(2)}deg) translateY(-4px)`;
        el.style.setProperty('--reflet-x', `${(x + 0.5) * 100}%`);
        el.style.setProperty('--reflet-y', `${(y + 0.5) * 100}%`);
        el.classList.add('incline');
      });
    };
    const surSortie = () => {
      cancelAnimationFrame(raf);
      el.style.transform = '';
      el.classList.remove('incline');
    };
    el.addEventListener('pointermove', surMouvement);
    el.addEventListener('pointerleave', surSortie);
    el._inclineNettoyage = () => {
      el.removeEventListener('pointermove', surMouvement);
      el.removeEventListener('pointerleave', surSortie);
      cancelAnimationFrame(raf);
    };
  },
  unmounted(el) {
    el._inclineNettoyage?.();
  },
};

// v-apparait : l'élément se révèle (fondu + glissement) quand il entre dans l'écran.
// Sans animation (ou sans IntersectionObserver), il est visible immédiatement.
let observateur = null;
function obtenirObservateur() {
  if (observateur) return observateur;
  observateur = new IntersectionObserver(
    (entrees) => {
      for (const e of entrees) {
        if (e.isIntersecting) {
          const cible = e.target;
          cible.classList.add('apparait-visible');
          cible.classList.remove('apparait-attente');
          observateur.unobserve(cible);
          // Une fois révélé, on retire les classes : plus de délai résiduel sur les survols
          setTimeout(() => {
            cible.classList.remove('apparait-visible');
            cible.style.removeProperty('--retard');
          }, 1100);
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
  );
  return observateur;
}

export const apparait = {
  mounted(el) {
    if (mouvementReduit() || !('IntersectionObserver' in window)) return;
    // Échelonnement léger selon la position dans la fratrie
    const index = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
    el.style.setProperty('--retard', `${Math.min(index, 8) * 45}ms`);
    el.classList.add('apparait-attente');
    obtenirObservateur().observe(el);
  },
  unmounted(el) {
    observateur?.unobserve(el);
  },
};
