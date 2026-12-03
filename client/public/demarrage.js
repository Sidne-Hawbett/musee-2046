/*
 * L'écran de démarrage, écrit directement dans index.html : il est là dès la première image,
 * avant React, et ne repart jamais de zéro. L'aiguille avance par « transform » en CSS (fluide
 * même pendant que le site se charge) ; ce script ne fait que suivre le millésime, puis, quand
 * React annonce que les données et la première page sont prêtes, finit le balayage, se pose sur
 * 2026 et s'efface. Fichier à part : la politique de sécurité interdit les scripts en ligne.
 */
(function () {
  var MINIMUM = 1200; // ms de balayage à la première visite
  var RETOUR = 350; // ms pour revenir de 2046 à 2026
  var PAUSE = 250;
  var SORTIE = 400;
  var VUE = 'musee2046.demarre';

  var html = document.documentElement;
  var ecran = document.getElementById('demarrage');
  var racine = document.getElementById('root');
  if (!ecran) return;

  // Les réglages du visiteur valent dès la première image.
  var r = {};
  try { r = JSON.parse(localStorage.getItem('musee2046.reglages')) || {}; } catch (e) { /* réglages illisibles */ }
  var demande = function (q) { return window.matchMedia(q).matches; };
  var contraste = r.theme === 'contraste' || ((!r.theme || r.theme === 'auto') && demande('(prefers-contrast: more)'));
  var reduit = Boolean(r.mouvementReduit) || demande('(prefers-reduced-motion: reduce)');
  html.style.fontSize = (r.taille || 100) + '%';
  html.dataset.theme = r.theme || 'auto';
  html.classList.toggle('contraste-eleve', contraste);
  html.classList.toggle('mouvement-reduit', reduit);
  html.classList.toggle('police-lisible', Boolean(r.policeLisible));

  var revenu = false; // déjà passé par ici pendant cette session
  try { revenu = sessionStorage.getItem(VUE) === '1'; } catch (e) { /* stockage refusé */ }
  var anime = r.demarrageAnime !== false && !reduit && !contraste && !revenu && Boolean(ecran.animate);

  var course = ecran.querySelector('.dm-course');
  var annee = ecran.querySelector('.dm-annee');
  var texte = ecran.querySelector('.dm-texte');
  var depart = performance.now();
  var compteur = 0;
  var fini = false;

  if (racine) racine.inert = true;

  // Où en est l'aiguille, de 0 (2006) à 1 (2046).
  function position() {
    var m = getComputedStyle(course).transform;
    return m === 'none' ? 0 : new DOMMatrixReadOnly(m).m41 / course.offsetWidth;
  }
  function suivre() {
    var a = String(Math.round(2006 + 40 * Math.min(1, Math.max(0, position()))));
    if (annee.textContent !== a) annee.textContent = a;
  }

  if (anime) {
    ecran.classList.add('dm-anime');
    annee.textContent = '2006';
    compteur = setInterval(suivre, 66);
  }

  function retirer() {
    if (racine) racine.inert = false;
    ecran.remove();
  }

  function sortir(duree) {
    if (racine) racine.inert = false;
    try { sessionStorage.setItem(VUE, '1'); } catch (e) { /* stockage refusé */ }
    if (!ecran.animate) return retirer();
    ecran.style.pointerEvents = 'none';
    var images = anime
      ? [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6%)' }]
      : [{ opacity: 1 }, { opacity: 0 }];
    ecran.animate(images, { duration: duree, easing: 'ease-in', fill: 'forwards' });
    return setTimeout(retirer, duree);
  }

  function pret() {
    if (fini) return;
    fini = true;
    if (!anime) {
      // Visite suivante et tout est déjà là : rien à montrer.
      if (revenu && performance.now() - depart < 200) retirer();
      else sortir(200);
      return;
    }
    // L'aiguille accélère jusqu'au bout, puis se pose sur 2026.
    var p = Math.min(1, Math.max(0, position()));
    var aller = Math.max(80, (1 - p) * 700, MINIMUM - (performance.now() - depart) - RETOUR);
    var total = aller + RETOUR;
    course.animate([
      { transform: 'translateX(' + p * 100 + '%)', easing: 'ease-in-out' },
      { transform: 'translateX(100%)', offset: aller / total, easing: 'ease-out' },
      { transform: 'translateX(50%)' },
    ], { duration: total, fill: 'forwards' });
    ecran.classList.remove('dm-anime');
    setTimeout(function () {
      clearInterval(compteur);
      annee.textContent = '2026';
      texte.textContent = '2026 · aujourd’hui';
      setTimeout(function () { sortir(SORTIE); }, PAUSE);
    }, total);
  }

  window.musee2046Demarrage = { pret: pret };
  setTimeout(pret, 20000); // jamais d'écran bloqué
}());
