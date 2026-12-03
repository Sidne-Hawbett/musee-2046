import { useId, useState } from 'react';
import { useTitre } from '../hooks/useTitre.js';
import { appeler, ErreurAdmin } from './api.js';
import { ChampSecret, Sommaire, Texte, useEnvoi } from './formulaire.jsx';
import {
  controlesMotDePasse, force, FORCES, genererMotDePasse, identifiantValide, normaliserIdentifiant,
  refusNouveauMotDePasse, REGLE_IDENTIFIANT, MOT_DE_PASSE_MAX,
} from './regles.js';
import { useAdmin } from './contexte.js';

const NOMS = {
  identifiant: 'Nouvel identifiant',
  nouveau: 'Nouveau mot de passe',
  confirmation: 'Confirmation',
  actuel: 'Mot de passe actuel',
};

const reussite = (nom, mot) => {
  if (nom && mot) return 'Identifiant et mot de passe changés. Les autres appareils ont été déconnectés.';
  return mot ? 'Mot de passe changé. Les autres appareils ont été déconnectés.' : 'Identifiant changé : vous êtes toujours connecté.';
};

// Un seul formulaire : on change ce qu'on veut, puis le mot de passe actuel confirme le tout.
function ModifierCompte() {
  const { session, renommer, auDeconnecte } = useAdmin();
  const [identifiant, setIdentifiant] = useState(session);
  const [nouveau, setNouveau] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [actuel, setActuel] = useState('');
  const [visibles, setVisibles] = useState({ nouveau: false, confirmation: false });
  const [genere, setGenere] = useState(false);
  const [copie, setCopie] = useState('');
  const envoi = useEnvoi(auDeconnecte);
  const idTitre = useId();
  const idForce = useId();
  const idControles = useId();
  const idEgalite = useId();
  const idRaison = useId();

  const nomChange = normaliserIdentifiant(identifiant) !== session;
  const motSaisi = nouveau !== '' || confirmation !== '';
  const modifie = nomChange || motSaisi;
  const nomEnDirect = nomChange && !identifiantValide(identifiant) ? `${REGLE_IDENTIFIANT}.` : null;
  const niveau = force(nouveau);
  const identiques = confirmation !== '' && confirmation === nouveau;

  // Un champ retouché perd son message ; le bilan précédent ne vaut plus.
  const saisir = (nom, poser) => (valeur) => {
    poser(valeur);
    envoi.oublier(nom);
    if (nom === 'nouveau' || nom === 'confirmation') {
      setGenere(false);
      setCopie('');
    }
  };
  const voir = (nom) => (v) => setVisibles((x) => ({ ...x, [nom]: v }));

  function generer() {
    const mot = genererMotDePasse();
    setNouveau(mot);
    setConfirmation(mot);
    setVisibles({ nouveau: true, confirmation: true });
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
    if (!modifie || envoi.enCours) return;
    const fait = await envoi.envoyer(async () => {
      const champs = {};
      if (nomEnDirect) champs.identifiant = nomEnDirect;
      if (motSaisi) {
        const refus = refusNouveauMotDePasse(nouveau, actuel, normaliserIdentifiant(identifiant));
        if (refus) champs.nouveau = refus;
        if (confirmation !== nouveau || !confirmation) champs.confirmation = confirmation ? 'Les deux saisies diffèrent.' : 'Confirmez le nouveau mot de passe.';
      }
      if (!actuel) champs.actuel = 'Saisissez votre mot de passe actuel.';
      if (Object.keys(champs).length) throw new ErreurAdmin('Certains champs sont à corriger.', 400, champs);
      return appeler('/compte', 'PUT', { identifiant, nouveau, confirmation, actuel });
    }, reussite(nomChange, motSaisi));
    if (!fait) return;
    setIdentifiant(fait.resultat.identifiant);
    setNouveau('');
    setConfirmation('');
    setActuel('');
    setVisibles({ nouveau: false, confirmation: false });
    setGenere(false);
    setCopie('');
    renommer(fait.resultat.identifiant);
  }

  return (
    <form ref={envoi.formulaire} className="admin-formulaire compte-carte" onSubmit={envoyer} noValidate aria-labelledby={idTitre}>
      <h2 id={idTitre}>Modifier mon compte</h2>
      <Sommaire envoi={envoi} noms={NOMS} />

      <fieldset className="admin-section">
        <legend>Identifiant</legend>
        <Texte
          libelle={NOMS.identifiant}
          name="identifiant"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={40}
          aide={nomEnDirect || envoi.champs.identifiant ? undefined : `${REGLE_IDENTIFIANT}. Ne le changez que si vous le souhaitez.`}
          erreur={nomEnDirect || envoi.champs.identifiant}
          valeur={identifiant}
          onValeur={saisir('identifiant', setIdentifiant)}
        />
      </fieldset>

      <fieldset className="admin-section">
        <legend>Mot de passe</legend>
        <p className="admin-aide">Facultatif : laissez ces deux champs vides pour garder le mot de passe actuel.</p>
        <ChampSecret
          libelle={NOMS.nouveau}
          name="nouveau"
          autoComplete="new-password"
          maxLength={MOT_DE_PASSE_MAX}
          visible={visibles.nouveau}
          onVisible={voir('nouveau')}
          erreur={envoi.champs.nouveau}
          valeur={nouveau}
          onValeur={saisir('nouveau', setNouveau)}
          aria-describedby={motSaisi ? `${idForce} ${idControles}` : undefined}
        />
        {motSaisi && (
          <>
            <div className="compte-force" data-niveau={niveau}>
              <span className="compte-barre" aria-hidden="true">{FORCES.map((nom, i) => <span key={nom} className={i < niveau ? 'pleine' : undefined} />)}</span>
              <p id={idForce} aria-live="polite">Force : <strong>{niveau ? FORCES[niveau - 1] : 'à saisir'}</strong></p>
            </div>
            <ul id={idControles} className="compte-controles">
              {controlesMotDePasse(nouveau, actuel, normaliserIdentifiant(identifiant)).map((c) => (
                <li key={c.cle} className={c.juste ? 'juste' : undefined}>
                  <span aria-hidden="true">{c.juste ? '✓' : '○'}</span> {c.libelle}<span className="visuellement-cache"> : {c.juste ? 'fait' : 'à faire'}</span>
                </li>
              ))}
            </ul>
            <div className="compte-outils">
              <button type="button" className="bouton bouton-petit" onClick={generer}>Générer un mot de passe sûr</button>
              {genere && <button type="button" className="bouton bouton-petit" onClick={copier}>Copier<span className="visuellement-cache"> le mot de passe généré</span></button>}
            </div>
          </>
        )}
        <p className="admin-aide" role="status">{copie || (genere ? 'Mot de passe généré, dans les deux champs. Enregistrez-le dans votre gestionnaire.' : '')}</p>
        <ChampSecret
          libelle="Confirmer le nouveau mot de passe"
          name="confirmation"
          autoComplete="new-password"
          maxLength={MOT_DE_PASSE_MAX}
          visible={visibles.confirmation}
          onVisible={voir('confirmation')}
          erreur={envoi.champs.confirmation}
          valeur={confirmation}
          onValeur={saisir('confirmation', setConfirmation)}
          aria-describedby={idEgalite}
        >
          <p id={idEgalite} className={`compte-egalite${identiques ? ' juste' : ''}`} aria-live="polite">
            {confirmation ? (identiques ? '✓ identiques' : 'les deux saisies diffèrent') : ''}
          </p>
        </ChampSecret>
      </fieldset>

      <fieldset className="admin-section">
        <legend>Confirmation</legend>
        <ChampSecret
          libelle={NOMS.actuel}
          name="actuel"
          autoComplete="current-password"
          maxLength={MOT_DE_PASSE_MAX}
          aide="Demandé pour tout changement."
          erreur={envoi.champs.actuel}
          valeur={actuel}
          onValeur={saisir('actuel', setActuel)}
        />
        <p className="admin-reussite" role="status">{envoi.reussi}</p>
        {/* Inactif, il reste atteignable au clavier et dit pourquoi. */}
        <button type="submit" className="bouton bouton-principal" aria-disabled={!modifie || envoi.enCours} aria-describedby={modifie ? undefined : idRaison}>
          {envoi.enCours ? 'Enregistrement…' : 'Enregistrer les modifications'}
        </button>
        {!modifie && <p id={idRaison} className="admin-raison">Aucune modification à enregistrer</p>}
      </fieldset>
    </form>
  );
}

export default function Compte() {
  useTitre('Espace admin : mon compte');
  return (
    <>
      <ModifierCompte />
      <p className="compte-aide">Mot de passe oublié ? Sur le serveur : <code>npm run admin:mot-de-passe</code></p>
    </>
  );
}
