import { useEffect, useId, useRef, useState } from 'react';
import Icone from '../components/Icone.jsx';

// Un envoi : les erreurs du serveur vont sous leur champ, le focus à la première.
export function useEnvoi(auDeconnecte) {
  const formulaire = useRef(null);
  const [etat, setEtat] = useState({ enCours: false, message: '', champs: {}, reussi: '', n: 0 });

  useEffect(() => {
    if (!etat.message) return;
    const cible = formulaire.current?.querySelector('[aria-invalid="true"]') ?? formulaire.current?.querySelector('[role="alert"]');
    cible?.focus();
  }, [etat.n]);

  async function envoyer(action, reussi) {
    setEtat((e) => ({ ...e, enCours: true, message: '', reussi: '' }));
    try {
      const resultat = await action();
      setEtat((e) => ({ enCours: false, message: '', champs: {}, reussi, n: e.n }));
      return { resultat };
    } catch (erreur) {
      if (erreur.statut === 401) auDeconnecte?.();
      setEtat((e) => ({ enCours: false, message: erreur.message, champs: erreur.champs ?? {}, reussi: '', n: e.n + 1 }));
      return null;
    }
  }

  // Un champ corrigé perd son message sans attendre le prochain envoi.
  const oublier = (...noms) => setEtat((e) => {
    if (!noms.some((nom) => e.champs[nom])) return e;
    const champs = Object.fromEntries(Object.entries(e.champs).filter(([cle]) => !noms.includes(cle)));
    return { ...e, champs, message: Object.keys(champs).length ? e.message : '' };
  });

  return { formulaire, envoyer, oublier, ...etat };
}

// Message d'un envoi : l'échec est annoncé tout de suite, la réussite poliment.
export function Bilan({ envoi }) {
  return (
    <>
      {envoi.message && (
        <p className="admin-erreur" role="alert" tabIndex={-1}>
          {envoi.message}
          {Object.keys(envoi.champs).length > 0 && ` (${Object.keys(envoi.champs).length} à corriger)`}
        </p>
      )}
      <p className="admin-reussite" role="status">{envoi.reussi}</p>
    </>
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

export function Texte({ libelle, erreur, aide, valeur, onValeur, lignes, className, ...props }) {
  return (
    <Champ libelle={libelle} erreur={erreur} aide={aide} className={className}>
      {(a) => (lignes
        ? <textarea {...a} {...props} rows={lignes} value={valeur} onChange={(e) => onValeur(e.target.value)} />
        : <input type="text" autoComplete="off" {...a} {...props} value={valeur} onChange={(e) => onValeur(e.target.value)} />)}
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

// Un bouton de suppression, confirmée dans une fenêtre ; le focus commence sur « Annuler ».
export function Supprimer({ libelle, question, consequence, onConfirmer, desactive }) {
  const dialogue = useRef(null);
  const idTitre = useId();
  return (
    <>
      <button type="button" className="bouton admin-danger" disabled={desactive} onClick={() => dialogue.current.showModal()}>
        {libelle}
      </button>
      <dialog ref={dialogue} className="dialogue admin-confirmation" aria-labelledby={idTitre}>
        <h2 id={idTitre}>{question}</h2>
        <p>{consequence}</p>
        <div className="actions">
          <button type="button" className="bouton" autoFocus onClick={() => dialogue.current.close()}>Annuler</button>
          <button
            type="button"
            className="bouton admin-danger"
            onClick={() => {
              dialogue.current.close();
              onConfirmer();
            }}
          >
            Oui, supprimer
          </button>
        </div>
      </dialog>
    </>
  );
}
