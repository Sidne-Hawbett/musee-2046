import { useEffect, useId, useRef, useState } from 'react';
import Icone from '../components/Icone.jsx';
import { useCoquille } from './coquille.jsx';
import { compterMots } from './etat.js';

// Un envoi : les erreurs du serveur vont sous leur champ, le focus à la première ; la réussite
// s'annonce en message bref.
export function useEnvoi(auDeconnecte) {
  const coquille = useCoquille();
  const formulaire = useRef(null);
  const [etat, setEtat] = useState({ enCours: false, message: '', champs: {}, n: 0 });

  useEffect(() => {
    if (!etat.message) return;
    const cible = formulaire.current?.querySelector('[aria-invalid="true"]') ?? formulaire.current?.querySelector('[role="alert"]');
    cible?.focus();
  }, [etat.n]);

  async function envoyer(action, reussite) {
    setEtat((e) => ({ ...e, enCours: true, message: '' }));
    try {
      const resultat = await action();
      setEtat((e) => ({ enCours: false, message: '', champs: {}, n: e.n }));
      if (reussite) coquille?.annoncer(reussite);
      return { resultat };
    } catch (erreur) {
      if (erreur.statut === 401) auDeconnecte?.();
      setEtat((e) => ({ enCours: false, message: erreur.message, champs: erreur.champs ?? {}, n: e.n + 1 }));
      return null;
    }
  }

  // Un champ corrigé perd son message sans attendre le prochain envoi.
  const oublier = (...noms) => setEtat((e) => {
    if (!noms.some((nom) => e.champs[nom])) return e;
    const champs = Object.fromEntries(Object.entries(e.champs).filter(([cle]) => !noms.includes(cle)));
    return { ...e, champs, message: Object.keys(champs).length ? e.message : '' };
  });
  const effacer = () => setEtat((e) => ({ ...e, message: '', champs: {} }));

  return { formulaire, envoyer, oublier, effacer, ...etat };
}

// En tête de formulaire : un échec général (verrou, serveur) ou, s'il y a plusieurs erreurs, leur
// liste, chacune menant à son champ.
export function Sommaire({ envoi, noms = {} }) {
  const erreurs = Object.entries(envoi.champs);
  if (!envoi.message || erreurs.length === 1) return null;
  const aller = (cle) => envoi.formulaire.current?.querySelector(`[name="${cle}"]`)?.focus();
  return (
    <div className="admin-sommaire" role="alert" tabIndex={-1}>
      {erreurs.length === 0 ? <p>{envoi.message}</p> : (
        <>
          <p>{erreurs.length} champs à corriger :</p>
          <ul>
            {erreurs.map(([cle, message]) => (
              <li key={cle}><button type="button" className="lien-bouton" onClick={() => aller(cle)}>{noms[cle] ?? cle} : {message}</button></li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

// « Enregistrement… » et bouton inactif pendant l'envoi ; il reste atteignable au clavier.
export function Envoyer({ envoi, inactif = false, enCours = 'Enregistrement…', className = 'bouton bouton-principal', children, ...props }) {
  return (
    <button type="submit" {...props} className={className} aria-disabled={envoi.enCours || inactif}>
      {envoi.enCours ? enCours : children}
    </button>
  );
}

// La barre d'enregistrement reste en bas de l'écran tant que son formulaire est visible.
export function Barre({ envoi, modifie, creation = false, libelle = 'Enregistrer', enCours, onAnnuler }) {
  const idEtat = useId();
  let etat = modifie ? 'Modifications non enregistrées' : 'Aucune modification à enregistrer';
  if (creation && !modifie) etat = 'Remplissez la fiche, puis créez-la.';
  return (
    <div className={`admin-barre${modifie ? ' modifiee' : ''}`}>
      <p id={idEtat} role="status">{etat}</p>
      <div>
        <button type="button" className="bouton" aria-disabled={!creation && !modifie} onClick={() => (creation || modifie) && onAnnuler()}>Annuler</button>
        <Envoyer envoi={envoi} inactif={!creation && !modifie} enCours={enCours} aria-describedby={idEtat}>{libelle}</Envoyer>
      </div>
    </div>
  );
}

export function Section({ titre, children }) {
  return (
    <fieldset className="admin-section">
      <legend>{titre}</legend>
      {children}
    </fieldset>
  );
}

/*
 * Un champ libellé. « children » reçoit les attributs du contrôle : identifiant, et le lien vers
 * l'aide et l'erreur.
 */
export function Champ({ libelle, erreur, aide, className = '', children }) {
  const id = useId();
  const liens = [aide && `${id}-aide`, erreur && `${id}-erreur`].filter(Boolean).join(' ');
  return (
    <div className={`champ ${className}`.trim()}>
      <label htmlFor={id}>{libelle}</label>
      {children({ id, 'aria-invalid': erreur ? true : undefined, 'aria-describedby': liens || undefined })}
      {aide && <p id={`${id}-aide`} className="admin-aide">{aide}</p>}
      {erreur && <p id={`${id}-erreur`} className="admin-erreur-champ"><Icone nom="alerte" taille={16} /> {erreur}</p>}
    </div>
  );
}

const lier = (...liens) => liens.filter(Boolean).join(' ') || undefined;

// Un mot de passe, avec l'œil dans le champ pour l'afficher. « visible » et « onVisible » sont
// facultatifs : donnés, ils permettent à la page de montrer le champ elle-même.
export function ChampSecret({ libelle, erreur, aide, valeur, onValeur, visible, onVisible, children, ...props }) {
  const [interne, setInterne] = useState(false);
  const montre = visible ?? interne;
  const basculer = () => (onVisible ?? setInterne)(!montre);
  return (
    <Champ libelle={libelle} erreur={erreur} aide={aide}>
      {(a) => (
        <>
          <div className="champ-secret">
            <input
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              {...a}
              {...props}
              type={montre ? 'text' : 'password'}
              aria-describedby={lier(a['aria-describedby'], props['aria-describedby'])}
              value={valeur}
              onChange={(e) => onValeur(e.target.value)}
            />
            <button
              type="button"
              className="champ-oeil"
              onClick={basculer}
              aria-label={montre ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              aria-describedby={`${a.id}-nom`}
              aria-controls={a.id}
            >
              <Icone nom={montre ? 'oeilBarre' : 'oeil'} />
            </button>
            <span id={`${a.id}-nom`} hidden>Champ « {libelle} »</span>
          </div>
          {children}
        </>
      )}
    </Champ>
  );
}

// Le compteur d'un champ limité. « mots » : limite conseillée ; « caracteres » : limite ferme.
function Compteur({ id, valeur, mots, caracteres }) {
  const max = mots ?? caracteres;
  const n = mots ? compterMots(valeur) : valeur.length;
  const trop = n > max;
  const unite = mots ? 'mots' : 'caractères';
  return (
    <>
      <p id={id} className={`admin-compteur${trop ? ' trop' : ''}`}>
        {trop && <Icone nom="alerte" taille={16} />} {n} / {max} {unite}{trop && ' : trop long'}
      </p>
      <span className="visuellement-cache" role="status">{trop ? `Plus de ${max} ${unite}.` : ''}</span>
    </>
  );
}

export function Texte({ libelle, erreur, aide, valeur, onValeur, lignes, className, mots, caracteres, ...props }) {
  const idCompteur = useId();
  const compte = mots || caracteres;
  return (
    <Champ libelle={libelle} erreur={erreur} aide={aide} className={className}>
      {(a) => {
        const commun = {
          ...a,
          ...props,
          'aria-describedby': lier(a['aria-describedby'], props['aria-describedby'], compte && idCompteur),
          value: valeur,
          onChange: (e) => onValeur(e.target.value),
        };
        return (
          <>
            {lignes ? <textarea {...commun} rows={lignes} /> : <input type="text" autoComplete="off" {...commun} />}
            {compte ? <Compteur id={idCompteur} valeur={valeur} mots={mots} caracteres={caracteres} /> : null}
          </>
        );
      }}
    </Champ>
  );
}

export function Choix({ libelle, erreur, valeur, onValeur, children, ...props }) {
  return (
    <Champ libelle={libelle} erreur={erreur}>
      {(a) => (
        <span className="deroulant">
          <select {...a} {...props} value={valeur} onChange={(e) => onValeur(e.target.value)}>{children}</select>
        </span>
      )}
    </Champ>
  );
}

// Un bouton de suppression, confirmée dans une fenêtre qui dit ce qui disparaîtra ; le focus
// commence sur « Annuler ».
export function Supprimer({ libelle, question, consequence, onOuvrir, onConfirmer, enCours, raison }) {
  const dialogue = useRef(null);
  const annuler = useRef(null);
  const idTitre = useId();
  const idRaison = useId();
  const inactif = Boolean(raison) || enCours;
  function ouvrir() {
    if (inactif) return;
    onOuvrir?.();
    dialogue.current.showModal();
    annuler.current.focus();
  }
  return (
    <div className="admin-suppression">
      <button type="button" className="bouton admin-danger" aria-disabled={inactif} aria-describedby={raison ? idRaison : undefined} onClick={ouvrir}>
        {enCours ? 'Suppression…' : libelle}
      </button>
      {raison && <p id={idRaison} className="admin-raison">{raison}</p>}
      <dialog ref={dialogue} className="dialogue admin-confirmation" aria-labelledby={idTitre}>
        <h2 id={idTitre}>{question}</h2>
        <div aria-live="polite">{consequence}</div>
        <div className="actions">
          <button ref={annuler} type="button" className="bouton" onClick={() => dialogue.current.close()}>Annuler</button>
          <button
            type="button"
            className="bouton admin-danger-plein"
            onClick={() => {
              dialogue.current.close();
              onConfirmer();
            }}
          >
            Oui, supprimer
          </button>
        </div>
      </dialog>
    </div>
  );
}
