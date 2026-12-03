// La coquille de l'espace admin : menu, messages brefs, alerte avant de quitter une fiche
// modifiée, Ctrl+S.
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useBlocker, useLocation } from 'react-router-dom';
import Icone from '../components/Icone.jsx';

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
export function EnTete({ titre, fil = [], action }) {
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
    </header>
  );
}

export function Vide({ children }) {
  return <div className="admin-vide">{children}</div>;
}

const LIENS = [
  { vers: '/admin', texte: 'Tableau de bord', exact: true },
  { vers: '/admin/oeuvres', texte: 'Œuvres' },
  { vers: '/admin/salles', texte: 'Salles et époques', aussi: '/admin/epoques' },
  { vers: '/admin/compte', texte: 'Mon compte' },
];

function Menu({ session, onDeconnecter, enSortie }) {
  const { pathname } = useLocation();
  const [ouvert, setOuvert] = useState(false);
  const bouton = useRef(null);
  const idMenu = useId();
  useEffect(() => setOuvert(false), [pathname]);
  return (
    <div
      className="admin-menu"
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !ouvert) return;
        setOuvert(false);
        bouton.current.focus();
      }}
    >
      <p className="admin-marque">Espace admin</p>
      <button ref={bouton} type="button" className="bouton admin-burger" aria-expanded={ouvert} aria-controls={idMenu} onClick={() => setOuvert((o) => !o)}>
        <Icone nom={ouvert ? 'fermer' : 'menu'} /> Menu admin
      </button>
      <div id={idMenu} className={`admin-tiroir${ouvert ? ' ouvert' : ''}`}>
        <nav aria-label="Espace admin">
          <ul>
            {LIENS.map((l) => (
              <li key={l.vers}>
                <NavLink to={l.vers} end={l.exact} className={({ isActive }) => (isActive || (l.aussi && pathname.startsWith(l.aussi)) ? 'active' : undefined)}>
                  {l.texte}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="admin-menu-bas">
          <p>Connecté en tant que <strong>{session}</strong></p>
          <a href="/" target="_blank" rel="noopener">Voir le site ↗<span className="visuellement-cache"> (nouvel onglet)</span></a>
          <button type="button" className="bouton bouton-petit" onClick={onDeconnecter} aria-disabled={enSortie}>
            {enSortie ? 'Déconnexion…' : 'Se déconnecter'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Coquille({ session, onDeconnecter, children }) {
  const fiches = useRef(new Map()).current;
  const [message, setMessage] = useState({ texte: '', n: 0 });
  const [sortie, setSortie] = useState(null); // { continuer, rester } : confirmation demandée
  const [enSortie, setEnSortie] = useState(false);
  const dialogue = useRef(null);
  const idTitre = useId();

  const modifiees = useCallback(() => [...fiches.values()].some((f) => f.modifie), [fiches]);
  const annoncer = useCallback((texte) => setMessage((m) => ({ texte, n: m.n + 1 })), []);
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
    const avantDeFermer = (e) => {
      if (!modifiees()) return;
      e.preventDefault();
      e.returnValue = '';
    };
    const raccourci = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.key.toLowerCase() !== 's' || !fiches.size) return;
      e.preventDefault();
      if (document.querySelector('dialog[open]')) return;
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
  }, [fiches, modifiees]);

  // Le message bref s'efface de lui-même.
  useEffect(() => {
    if (!message.texte) return undefined;
    const t = setTimeout(() => setMessage((m) => ({ ...m, texte: '' })), 8000);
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
      <div className="conteneur page admin admin-coquille">
        <Menu session={session} onDeconnecter={demanderSortie} enSortie={enSortie} />
        <div className="admin-contenu">{children}</div>

        <div className={`admin-message${message.texte ? '' : ' vide'}`}>
          <p role="status">{message.texte}</p>
          {message.texte && (
            <button type="button" className="champ-fermer" aria-label="Fermer le message" onClick={() => setMessage((m) => ({ ...m, texte: '' }))}>
              <Icone nom="fermer" />
            </button>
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
