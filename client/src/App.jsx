import { useEffect, useRef, useState } from 'react';
import { Outlet, ScrollRestoration, useLocation, useNavigate, useNavigation } from 'react-router-dom';
import { useAttente } from './hooks/useAttente.js';
import { useMusee } from './stores/musee.js';
import { useMemoire, useProgression } from './stores/memoire.js';
import Entete from './components/Entete.jsx';
import Pied from './components/Pied.jsx';
import BoutonRetour from './components/BoutonRetour.jsx';
import MessageFinal from './components/MessageFinal.jsx';
import CarteEpoque from './components/CarteEpoque.jsx';
import { ambianceActive, useReglages } from './stores/reglages.js';
import { useEpoque } from './stores/epoque.js';

// Pages à l'habillage sombre (fond noir).
const estPageSombre = (chemin) =>
  chemin === '/'
  || chemin === '/recherche'
  || chemin === '/quiz'
  || chemin === '/frise'
  || /^\/cyber\/?$/.test(chemin)
  || /^\/salles(\/|$)/.test(chemin)
  || /^\/visite(\/|$)/.test(chemin);

// Pages sans bouton « Retour à l'accueil ».
const sansRetour = (chemin) =>
  chemin === '/'
  || chemin === '/quiz'
  || chemin === '/salles'
  || chemin === '/frise'
  || chemin === '/recherche'
  // Page sombre : la barre de navigation y est posée sur le contenu et couvrirait le bouton.
  || /^\/cyber\/?$/.test(chemin);

// Les routes immersives occupent tout l'écran, sans en-tête ni pied de page.
const estImmersive = (chemin) => /^\/visite(\/|$)|^\/visite-guidee(\/|$)/.test(chemin);

// Se déplacer dans la visite ne change pas de « page » : le focus y reste en place.
const cleDeVue = (chemin) => {
  if (/^\/visite(\/|$)/.test(chemin)) return '/visite';
  if (/^\/visite-guidee(\/|$)/.test(chemin)) return '/visite-guidee';
  return chemin;
};

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

// Easter egg : le code Konami mène à la salle secrète des 20 ans.
function useKonami() {
  const naviguer = useNavigate();
  const aller = useRef(naviguer);
  aller.current = naviguer;
  useEffect(() => {
    let position = 0;
    function surTouche(e) {
      if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
      const touche = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      position = touche === KONAMI[position] ? position + 1 : touche === KONAMI[0] ? 1 : 0;
      if (position === KONAMI.length) {
        position = 0;
        aller.current('/vingt-ans');
      }
    }
    window.addEventListener('keydown', surTouche);
    return () => window.removeEventListener('keydown', surTouche);
  }, []);
}

export default function App() {
  const { pathname } = useLocation();
  const etat = useMusee((s) => s.etat);
  const charger = useMusee((s) => s.charger);
  const { complete } = useProgression();
  const messageFinalVu = useMemoire((s) => s.messageFinalVu);
  const [annonce, setAnnonce] = useState('');
  const vue = cleDeVue(pathname);
  const vuePrecedente = useRef(vue);
  const immersive = estImmersive(pathname);
  // L'espace admin a sa propre coquille : ni en-tête ni pied du musée, et son propre « main ».
  const admin = /^\/admin(\/|$)/.test(pathname);
  const annonceEpoque = useEpoque((s) => s.annonce);
  const ambiance = useReglages(ambianceActive);
  useKonami();
  const chargement = etat === 'vide' || etat === 'chargement';
  // Une page ou des données qui se font attendre : un trait en haut, seulement si cela se remarque.
  const attente = useAttente(useNavigation().state === 'loading' || chargement, 150);

  useEffect(() => {
    charger();
  }, [charger]);

  // L'accueil, les salles, la collection et la recherche ont un fond noir.
  useEffect(() => {
    const racine = document.documentElement.classList;
    racine.toggle('page-accueil', pathname === '/');
    racine.toggle('page-recherche', pathname === '/recherche');
    racine.toggle('page-sombre', estPageSombre(pathname));
  }, [pathname]);

  // Les données et la première page sont là : l'écran de démarrage (index.html) peut partir.
  useEffect(() => {
    if (chargement) return undefined;
    const t = setTimeout(() => window.musee2046Demarrage?.pret(), 30);
    return () => clearTimeout(t);
  }, [chargement]);

  // Changement de page : on annonce le nouveau titre aux lecteurs d'écran et on place
  // le focus au début du contenu (sauf au tout premier chargement).
  useEffect(() => {
    if (vuePrecedente.current === vue) return undefined;
    vuePrecedente.current = vue;
    const t = setTimeout(() => {
      setAnnonce(document.title);
      // Un lien vers une ancre a pu placer le focus plus bas dans la page : on l'y laisse.
      const contenu = document.getElementById('contenu');
      const cible = window.location.hash && contenu?.contains(document.activeElement);
      if (!cible) contenu?.focus({ preventScroll: true });
    }, 80);
    return () => clearTimeout(t);
  }, [vue]);

  function allerAuContenu(e) {
    e.preventDefault();
    document.getElementById('contenu')?.focus();
  }

  let page = <Outlet />;
  if (etat === 'erreur') {
    page = (
      <div className="conteneur page etroit" role="alert">
        <h1>Les souvenirs n'ont pas pu être chargés</h1>
        <p>Le serveur du musée ne répond pas. Vérifiez votre connexion puis réessayez.</p>
        <button className="bouton bouton-principal" type="button" onClick={charger}>Réessayer</button>
      </div>
    );
  } else if (chargement) page = <div className="attente-contenu" />;

  return (
    <>
      <a href="#contenu" className="lien-evitement" onClick={allerAuContenu}>Aller au contenu</a>
      <div className="ambiance-fond" aria-hidden="true" />
      {!immersive && !admin && <Entete />}
      {!immersive && !admin && !sansRetour(pathname) && !/^\/salles(\/|$)/.test(pathname) && <BoutonRetour />}

      {admin && !chargement && etat !== 'erreur' ? page : <main id="contenu" tabIndex={-1}>{page}</main>}
      {attente && (
        <div className="progression-page" role="status"><span className="visuellement-cache">Chargement…</span></div>
      )}

      {!immersive && !admin && <Pied />}
      {/* Avec l'ambiance, c'est la carte d'entrée qui annonce l'époque. */}
      <p className="visuellement-cache" aria-live="polite" aria-atomic="true">{ambiance ? '' : annonceEpoque}</p>
      <CarteEpoque />
      {complete && !messageFinalVu && !admin && <MessageFinal />}

      <p className="visuellement-cache" aria-live="polite" aria-atomic="true">{annonce}</p>
      <ScrollRestoration getKey={(emplacement) => emplacement.key} />
    </>
  );
}
