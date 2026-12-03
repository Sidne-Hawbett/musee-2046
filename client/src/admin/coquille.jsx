// La coquille de l'espace admin : barre du haut, menu de côté (tiroir sur téléphone), recherche
// Ctrl+K, messages brefs, alerte avant de quitter une fiche modifiée, Ctrl+S.
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useBlocker, useLocation } from 'react-router-dom';
import Icone from '../components/Icone.jsx';
import Symbole from '../components/Symbole.jsx';
import { useInterface } from '../stores/interface.js';
import Palette from './palette.jsx';
import Raccourcis, { toucheAideActive } from './raccourcis.jsx';
import { useAdmin } from './contexte.js';

const ContexteCoquille = createContext(null);
export const useCoquille = () => useContext(ContexteCoquille);

// Un formulaire se déclare : modifié ou non, et son élément (pour Ctrl+S).
export function useFiche(formulaire, modifie) {
  const coquille = useCoquille();
  const id = useId();
  useEffect(() => {
    coquille?.fiches.set(id, { formulaire, modifie });
  });
  useEffect(() => () => coquille?.fiches.delete(id), [coquille, id]);
}

// Titre de page, fil d'Ariane et action principale sur la même ligne.
export function EnTete({ titre, fil = [], action, sous }) {
  return (
    <header className="admin-entete">
      {fil.length > 0 && (
        <nav aria-label="Fil d'Ariane">
          <ol className="admin-fil">
            {fil.map((f) => <li key={f.vers}><Link to={f.vers}>{f.texte}</Link></li>)}
            <li aria-current="page">{titre}</li>
          </ol>
        </nav>
      )}
      <div className="admin-titre">
        <h1>{titre}</h1>
        {action}
      </div>
      {sous && <p className="admin-sous-titre">{sous}</p>}
    </header>
  );
}

export function Vide({ children }) {
  return <div className="admin-vide">{children}</div>;
}

// La petite roue d'un bouton au travail ; son texte dit déjà ce qui se passe.
export function Roue() {
  return <span className="bo-roue" aria-hidden="true" />;
}

const EN_SAISIE = 'input:not([type="checkbox"]):not([type="radio"]), textarea, select, [contenteditable]:not([contenteditable="false"])';

const LIENS = [
  { vers: '/admin', texte: 'Tableau de bord', icone: 'tableau', exact: true },
  { vers: '/admin/oeuvres', texte: 'Œuvres', icone: 'cadre', compte: true },
  { vers: '/admin/salles', texte: 'Salles et époques', icone: 'salles', aussi: '/admin/epoques' },
  { vers: '/admin/journal', texte: 'Journal', icone: 'journal' },
];
const COMPTE = { vers: '/admin/compte', texte: 'Mon compte', icone: 'personne' };

function Navigation() {
  const { pathname } = useLocation();
  const { contenu: { oeuvres } } = useAdmin();
  const lien = (l) => (
    <li key={l.vers}>
      <NavLink to={l.vers} end={l.exact} className={({ isActive }) => (isActive || (l.aussi && pathname.startsWith(l.aussi)) ? 'active' : undefined)}>
        <Icone nom={l.icone} />
        <span>{l.texte}</span>
        {l.compte && <span className="bo-pastille">{oeuvres.length}<span className="visuellement-cache"> œuvres</span></span>}
      </NavLink>
    </li>
  );
  return (
    <nav aria-label="Espace admin" className="bo-nav">
      <ul>{LIENS.map(lien)}</ul>
      <ul className="bo-nav-bas">{lien(COMPTE)}</ul>
    </nav>
  );
}

// Le menu du compte : un bouton rond à l'initiale, qui déplie ses actions.
function MenuCompte({ session, onDeconnecter, enSortie, onRaccourcis }) {
  const { pathname } = useLocation();
  const ouvrirReglages = useInterface((s) => s.ouvrirReglages);
  const [ouvert, setOuvert] = useState(false);
  const racine = useRef(null);
  const bouton = useRef(null);
  const idMenu = useId();
  useEffect(() => setOuvert(false), [pathname]);
  useEffect(() => {
    if (!ouvert) return undefined;
    const dehors = (e) => !racine.current.contains(e.target) && setOuvert(false);
    document.addEventListener('pointerdown', dehors);
    return () => document.removeEventListener('pointerdown', dehors);
  }, [ouvert]);
  const fermer = () => {
    setOuvert(false);
    bouton.current.focus();
  };
  return (
    <div
      ref={racine}
      className="bo-compte"
      onKeyDown={(e) => e.key === 'Escape' && ouvert && fermer()}
      onBlur={(e) => e.relatedTarget && !racine.current.contains(e.relatedTarget) && setOuvert(false)}
    >
      <button ref={bouton} type="button" className="bo-initiale" aria-expanded={ouvert} aria-controls={idMenu} aria-label={`Menu du compte ${session}`} onClick={() => setOuvert((o) => !o)}>
        <span aria-hidden="true">{session.charAt(0).toUpperCase()}</span>
      </button>
      <div id={idMenu} className="bo-deroule" hidden={!ouvert}>
        <p>Connecté en tant que <strong>{session}</strong></p>
        <ul>
          <li><Link to="/admin/compte"><Icone nom="personne" /> Mon compte</Link></li>
          <li><button type="button" aria-haspopup="dialog" onClick={() => { fermer(); ouvrirReglages(); }}><Icone nom="accessibilite" /> Réglages d'affichage</button></li>
          <li><button type="button" aria-haspopup="dialog" onClick={() => { fermer(); onRaccourcis(); }}><Icone nom="clavier" /> Raccourcis clavier</button></li>
          <li><button type="button" onClick={onDeconnecter} aria-disabled={enSortie} aria-busy={enSortie || undefined}>{enSortie ? <Roue /> : <Icone nom="sortie" />} {enSortie ? 'Déconnexion…' : 'Se déconnecter'}</button></li>
        </ul>
      </div>
    </div>
  );
}

function Haut({ session, onDeconnecter, enSortie, onRecherche, onRaccourcis, onMenu, menuOuvert }) {
  return (
    <header className="bo-haut">
      <button type="button" className="bouton bouton-petit bo-burger" aria-haspopup="dialog" aria-expanded={menuOuvert} onClick={onMenu}>
        <Icone nom="menu" /> <span>Menu</span>
      </button>
      <Link to="/admin" className="bo-marque">
        <Symbole taille={32} />
        <span><strong>Musée 2046</strong> · Admin</span>
      </Link>
      <button type="button" className="bo-recherche" aria-haspopup="dialog" aria-keyshortcuts="Control+K" onClick={onRecherche}>
        <Icone nom="recherche" />
        <span>Rechercher</span>
        <kbd aria-hidden="true">Ctrl K</kbd>
      </button>
      <a className="bo-voir" href="/" target="_blank" rel="noopener">
        <span>Voir le site</span> <Icone nom="externe" taille={18} /><span className="visuellement-cache"> (nouvel onglet)</span>
      </a>
      <MenuCompte session={session} onDeconnecter={onDeconnecter} enSortie={enSortie} onRaccourcis={onRaccourcis} />
    </header>
  );
}

const SANS_MESSAGE = { texte: '', action: null, duree: 8000, n: 0 };

export function Coquille({ session, onDeconnecter, children }) {
  const fiches = useRef(new Map()).current;
  const [message, setMessage] = useState(SANS_MESSAGE);
  const [sortie, setSortie] = useState(null); // { continuer, rester } : confirmation demandée
  const [enSortie, setEnSortie] = useState(false);
  const [palette, setPalette] = useState(false);
  const [menu, setMenu] = useState(false);
  const [aide, setAide] = useState(false);
  const [toucheAide, setToucheAide] = useState(toucheAideActive);
  const dialogue = useRef(null);
  const tiroir = useRef(null);
  const idTitre = useId();
  const { pathname } = useLocation();

  const modifiees = useCallback(() => [...fiches.values()].some((f) => f.modifie), [fiches]);
  const annoncer = useCallback((texte, { action = null, duree = 8000 } = {}) => setMessage((m) => ({ texte, action, duree, n: m.n + 1 })), []);
  const taire = () => setMessage((m) => ({ ...SANS_MESSAGE, n: m.n }));
  const coquille = useMemo(() => ({
    fiches,
    annoncer,
    // Juste avant une navigation voulue (après création ou suppression) : rien à protéger.
    liberer: () => fiches.forEach((f) => { f.modifie = false; }),
  }), [fiches, annoncer]);

  const bloqueur = useBlocker(useCallback(
    ({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname && modifiees(),
    [modifiees],
  ));
  useEffect(() => {
    if (bloqueur.state === 'blocked') setSortie({ continuer: () => bloqueur.proceed(), rester: () => bloqueur.reset() });
  }, [bloqueur.state]);

  useEffect(() => {
    if (sortie && !dialogue.current.open) dialogue.current.showModal();
  }, [sortie]);

  function repondre(quitter) {
    const demande = sortie;
    dialogue.current.close();
    setSortie(null);
    if (quitter) demande.continuer();
    else demande.rester?.();
  }

  useEffect(() => {
    if (menu && !tiroir.current.open) tiroir.current.showModal();
    else if (!menu && tiroir.current.open) tiroir.current.close();
  }, [menu]);
  useEffect(() => setMenu(false), [pathname]);

  useEffect(() => {
    const avantDeFermer = (e) => {
      if (!modifiees()) return;
      e.preventDefault();
      e.returnValue = '';
    };
    const raccourci = (e) => {
      if (e.key === '?' && toucheAide && !e.ctrlKey && !e.metaKey && !e.repeat) {
        // Jamais pendant une saisie, ni par-dessus une autre fenêtre.
        if (e.target.closest?.(EN_SAISIE) || document.querySelector('dialog[open]')) return;
        e.preventDefault();
        setAide(true);
        return;
      }
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const touche = e.key.toLowerCase();
      if (touche === 'k') {
        e.preventDefault();
        if (!document.querySelector('dialog[open]:not(.bo-palette)')) setPalette((p) => !p);
        return;
      }
      if (touche !== 's' || !fiches.size) return;
      e.preventDefault();
      // Un panneau de saisie se referme et s'enregistre avec le reste ; une question attend sa réponse.
      const ouvert = document.querySelector('dialog[open]');
      if (ouvert && !ouvert.matches('[data-panneau]')) return;
      ouvert?.close();
      const liste = [...fiches.values()];
      const cible = liste.find((f) => f.formulaire.current?.contains(document.activeElement))
        ?? liste.find((f) => f.modifie) ?? liste[0];
      cible.formulaire.current?.requestSubmit();
    };
    window.addEventListener('beforeunload', avantDeFermer);
    window.addEventListener('keydown', raccourci);
    return () => {
      window.removeEventListener('beforeunload', avantDeFermer);
      window.removeEventListener('keydown', raccourci);
    };
  }, [fiches, modifiees, toucheAide]);

  // Le message bref s'efface de lui-même.
  useEffect(() => {
    if (!message.texte) return undefined;
    const t = setTimeout(taire, message.duree);
    return () => clearTimeout(t);
  }, [message.n]);

  async function sortir() {
    setEnSortie(true);
    await onDeconnecter();
    setEnSortie(false);
  }
  const demanderSortie = () => {
    if (enSortie) return;
    if (modifiees()) setSortie({ continuer: () => { coquille.liberer(); sortir(); } });
    else sortir();
  };

  return (
    <ContexteCoquille.Provider value={coquille}>
      <div className="admin bo">
        <Haut session={session} onDeconnecter={demanderSortie} enSortie={enSortie} onRecherche={() => setPalette(true)} onRaccourcis={() => setAide(true)} onMenu={() => setMenu(true)} menuOuvert={menu} />
        <div className="bo-corps">
          <div className="bo-cote"><div><Navigation /></div></div>
          <main id="contenu" tabIndex={-1} className="bo-contenu admin-contenu">{children}</main>
        </div>

        <dialog ref={tiroir} className="bo-tiroir" aria-label="Menu" onClose={() => setMenu(false)} onClick={(e) => e.target === tiroir.current && setMenu(false)}>
          <div>
            <button type="button" className="bouton bouton-petit" onClick={() => setMenu(false)}><Icone nom="fermer" /> Fermer le menu</button>
            {menu && <Navigation />}
          </div>
        </dialog>

        <Palette ouverte={palette} onFermer={() => setPalette(false)} />
        <Raccourcis ouverte={aide} onFermer={() => setAide(false)} active={toucheAide} onActive={setToucheAide} />

        <div className={`admin-message${message.texte ? '' : ' vide'}`}>
          <p role="status">{message.texte}</p>
          {message.texte && (
            <>
              {message.action && (
                <button type="button" className="bouton bouton-petit" onClick={() => { message.action.faire(); taire(); }}>{message.action.libelle}</button>
              )}
              <button type="button" className="champ-fermer" aria-label="Fermer le message" onClick={taire}>
                <Icone nom="fermer" />
              </button>
            </>
          )}
        </div>

        <dialog ref={dialogue} className="dialogue admin-confirmation" aria-labelledby={idTitre} onCancel={(e) => { e.preventDefault(); repondre(false); }}>
          <h2 id={idTitre}>Quitter sans enregistrer ?</h2>
          <p>Les modifications de cette page seront perdues.</p>
          <div className="actions">
            <button type="button" className="bouton" autoFocus onClick={() => repondre(false)}>Rester sur la page</button>
            <button type="button" className="bouton admin-danger-plein" onClick={() => repondre(true)}>Quitter sans enregistrer</button>
          </div>
        </dialog>
      </div>
    </ContexteCoquille.Provider>
  );
}
