import { useId, useState } from 'react';
import Icone from '../components/Icone.jsx';
import { useTitre } from '../hooks/useTitre.js';
import { appeler, ErreurAdmin } from './api.js';
import { Champ, Texte, useEnvoi } from './formulaire.jsx';
import {
  controlesMotDePasse, force, FORCES, genererMotDePasse, identifiantValide, normaliserIdentifiant,
  refusNouveauMotDePasse, REGLE_IDENTIFIANT, MOT_DE_PASSE_MAX,
} from './regles.js';
import { useAdmin } from './contexte.js';

const corriger = (champs) => new ErreurAdmin('Certains champs sont à corriger.', 400, champs);

// En tête de carte : un échec général (verrou, serveur) ou, s'il y a plusieurs erreurs, leur liste.
function Sommaire({ envoi, noms }) {
  const erreurs = Object.entries(envoi.champs);
  if (!envoi.message || erreurs.length === 1) return null;
  return (
    <div className="compte-sommaire" role="alert" tabIndex={-1}>
      {erreurs.length === 0 ? <p>{envoi.message}</p> : (
        <>
          <p>{erreurs.length} champs à corriger :</p>
          <ul>{erreurs.map(([cle, message]) => <li key={cle}>{noms[cle] ?? cle} : {message}</li>)}</ul>
        </>
      )}
    </div>
  );
}

// « Enregistrement… » et bouton inactif pendant l'envoi. Il reste atteignable au clavier : le
// focus ne se perd pas.
function Envoyer({ envoi, inactif = false, children }) {
  return (
    <button type="submit" className="bouton bouton-principal" aria-disabled={envoi.enCours || inactif}>
      {envoi.enCours ? 'Enregistrement…' : children}
    </button>
  );
}

function MotDePasse({ libelle, valeur, onValeur, erreur, visible, children, ...props }) {
  return (
    <Champ libelle={libelle} erreur={erreur}>
      {(a) => (
        <>
          <input
            {...a}
            type={visible ? 'text' : 'password'}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={MOT_DE_PASSE_MAX}
            {...props}
            aria-describedby={[a['aria-describedby'], props['aria-describedby']].filter(Boolean).join(' ') || undefined}
            value={valeur}
            onChange={(e) => onValeur(e.target.value)}
          />
          {children}
        </>
      )}
    </Champ>
  );
}

function CarteIdentifiant() {
  const { session, renommer, auDeconnecte } = useAdmin();
  const [nouveau, setNouveau] = useState('');
  const [actuel, setActuel] = useState('');
  const envoi = useEnvoi(auDeconnecte);
  const idTitre = useId();
  const valide = identifiantValide(nouveau);
  const different = normaliserIdentifiant(nouveau) !== session;
  // Pendant la frappe : la règle, puis ce qui manque.
  const enDirect = nouveau && (!valide ? `${REGLE_IDENTIFIANT}.` : !different ? 'C\'est déjà votre identifiant.' : null);
  const inactif = !valide || !different;

  async function envoyer(e) {
    e.preventDefault();
    if (inactif || envoi.enCours) return;
    const fait = await envoi.envoyer(async () => {
      if (!actuel) throw corriger({ actuel: 'Saisissez votre mot de passe actuel.' });
      return appeler('/compte/identifiant', 'PUT', { identifiant: nouveau, actuel });
    }, 'Identifiant changé : vous êtes toujours connecté.');
    setActuel('');
    if (!fait) return;
    setNouveau('');
    renommer(fait.resultat.identifiant);
  }

  return (
    <form ref={envoi.formulaire} className="admin-formulaire compte-carte" onSubmit={envoyer} noValidate aria-labelledby={idTitre}>
      <h2 id={idTitre}>Identifiant</h2>
      <p className="compte-actuel">Identifiant actuel : <strong>{session}</strong></p>
      <Sommaire envoi={envoi} noms={{ identifiant: 'Nouvel identifiant', actuel: 'Mot de passe actuel' }} />
      <Texte
        libelle="Nouvel identifiant"
        name="identifiant"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={32}
        aide={enDirect ? undefined : `${REGLE_IDENTIFIANT}.`}
        erreur={enDirect || envoi.champs.identifiant}
        valeur={nouveau}
        onValeur={(v) => { setNouveau(v); envoi.oublier('identifiant'); }}
      />
      <MotDePasse libelle="Mot de passe actuel" name="actuel" autoComplete="current-password" valeur={actuel} onValeur={(v) => { setActuel(v); envoi.oublier('actuel'); }} erreur={envoi.champs.actuel} />
      <p className="admin-reussite" role="status">{envoi.reussi}</p>
      <Envoyer envoi={envoi} inactif={inactif}>Changer l'identifiant</Envoyer>
    </form>
  );
}

function CarteMotDePasse() {
  const { session, auDeconnecte } = useAdmin();
  const vide = { actuel: '', nouveau: '', confirmation: '' };
  const [valeurs, setValeurs] = useState(vide);
  const [visible, setVisible] = useState(false);
  const [genere, setGenere] = useState(false);
  const [copie, setCopie] = useState('');
  const envoi = useEnvoi(auDeconnecte);
  const idTitre = useId();
  const idForce = useId();
  const idControles = useId();
  const idEgalite = useId();
  const { actuel, nouveau, confirmation } = valeurs;
  const changer = (cle) => (v) => {
    setValeurs((x) => ({ ...x, [cle]: v }));
    envoi.oublier(cle);
    if (cle !== 'actuel') {
      setGenere(false);
      setCopie('');
    }
  };
  const niveau = force(nouveau);
  const identiques = confirmation !== '' && confirmation === nouveau;

  function generer() {
    const mot = genererMotDePasse();
    setValeurs((x) => ({ ...x, nouveau: mot, confirmation: mot }));
    setVisible(true);
    setGenere(true);
    setCopie('');
    envoi.oublier('nouveau', 'confirmation');
  }

  async function copier() {
    try {
      await navigator.clipboard.writeText(nouveau);
      setCopie('Copié.');
    } catch {
      setCopie('Copie impossible : sélectionnez le texte du champ.');
    }
  }

  async function envoyer(e) {
    e.preventDefault();
    if (envoi.enCours) return;
    const fait = await envoi.envoyer(async () => {
      const champs = {};
      if (!actuel) champs.actuel = 'Saisissez votre mot de passe actuel.';
      const refus = refusNouveauMotDePasse(nouveau, actuel, session);
      if (refus) champs.nouveau = refus;
      if (!confirmation || confirmation !== nouveau) champs.confirmation = confirmation ? 'Les deux saisies diffèrent.' : 'Confirmez le nouveau mot de passe.';
      if (Object.keys(champs).length) throw corriger(champs);
      await appeler('/compte/mot-de-passe', 'PUT', valeurs);
    }, 'Mot de passe changé. Les autres appareils ont été déconnectés.');
    if (!fait) return;
    setValeurs(vide);
    setVisible(false);
    setGenere(false);
    setCopie('');
  }

  return (
    <form ref={envoi.formulaire} className="admin-formulaire compte-carte" onSubmit={envoyer} noValidate aria-labelledby={idTitre}>
      <h2 id={idTitre}>Mot de passe</h2>
      <Sommaire envoi={envoi} noms={{ actuel: 'Mot de passe actuel', nouveau: 'Nouveau mot de passe', confirmation: 'Confirmation' }} />
      {/* Pour les gestionnaires de mots de passe : à quel compte appartient le nouveau. */}
      <span className="visuellement-cache" aria-hidden="true"><input type="text" name="username" autoComplete="username" value={session} readOnly tabIndex={-1} /></span>
      <MotDePasse libelle="Mot de passe actuel" name="actuel" autoComplete="current-password" visible={false} valeur={actuel} onValeur={changer('actuel')} erreur={envoi.champs.actuel} />

      <MotDePasse libelle="Nouveau mot de passe" name="nouveau" autoComplete="new-password" visible={visible} valeur={nouveau} onValeur={changer('nouveau')} erreur={envoi.champs.nouveau} aria-describedby={`${idForce} ${idControles}`} />
      <div className="compte-outils">
        <button type="button" className="bouton bouton-petit" onClick={() => setVisible((v) => !v)}>
          <Icone nom={visible ? 'oeilBarre' : 'oeil'} /> {visible ? 'Masquer' : 'Afficher'}<span className="visuellement-cache"> le nouveau mot de passe</span>
        </button>
        <button type="button" className="bouton bouton-petit" onClick={generer}>Générer un mot de passe sûr</button>
        {genere && <button type="button" className="bouton bouton-petit" onClick={copier}>Copier<span className="visuellement-cache"> le mot de passe généré</span></button>}
      </div>
      <p className="admin-aide" role="status">{copie || (genere ? 'Mot de passe généré, dans les deux champs. Enregistrez-le dans votre gestionnaire.' : '')}</p>

      <div className="compte-force" data-niveau={niveau}>
        <span className="compte-barre" aria-hidden="true">{FORCES.map((nom, i) => <span key={nom} className={i < niveau ? 'pleine' : undefined} />)}</span>
        <p id={idForce} aria-live="polite">Force : <strong>{niveau ? FORCES[niveau - 1] : 'à saisir'}</strong></p>
      </div>
      <ul id={idControles} className="compte-controles">
        {controlesMotDePasse(nouveau, actuel, session).map((c) => (
          <li key={c.cle} className={c.juste ? 'juste' : undefined}>
            <span aria-hidden="true">{c.juste ? '✓' : '○'}</span> {c.libelle}<span className="visuellement-cache"> : {c.juste ? 'fait' : 'à faire'}</span>
          </li>
        ))}
      </ul>

      <MotDePasse libelle="Confirmer le nouveau mot de passe" name="confirmation" autoComplete="new-password" visible={visible} valeur={confirmation} onValeur={changer('confirmation')} erreur={envoi.champs.confirmation} aria-describedby={idEgalite}>
        <p id={idEgalite} className={`compte-egalite${identiques ? ' juste' : ''}`} aria-live="polite">
          {confirmation ? (identiques ? '✓ identiques' : 'les deux saisies diffèrent') : ''}
        </p>
      </MotDePasse>

      <p className="admin-reussite" role="status">{envoi.reussi}</p>
      <Envoyer envoi={envoi}>Changer le mot de passe</Envoyer>
    </form>
  );
}

export default function Compte() {
  useTitre('Espace admin : mon compte');
  return (
    <>
      <h2 className="visuellement-cache">Mon compte</h2>
      <div className="compte-cartes">
        <CarteIdentifiant />
        <CarteMotDePasse />
      </div>
      <p className="compte-aide">Mot de passe oublié ? Sur le serveur : <code>npm run admin:mot-de-passe</code></p>
    </>
  );
}
