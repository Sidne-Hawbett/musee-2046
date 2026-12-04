import { useEffect, useId, useRef, useState } from 'react';

// La décision de sécurité qui suit chaque coffre : une question à choix, une seule réponse,
// puis l'explication. Elle vient du dossier déchiffré : rien n'est dans le code du site.
export default function Decision({ decision, dejaPrise, onDecider }) {
  const id = useId();
  const [choix, setChoix] = useState(null);
  const [validee, setValidee] = useState(typeof dejaPrise === 'boolean');
  const retour = useRef(null);
  const bonne = validee && (typeof dejaPrise === 'boolean' && choix === null ? dejaPrise : choix === decision.bonne);

  useEffect(() => {
    if (validee) retour.current?.focus();
  }, [validee]);

  function valider(e) {
    e.preventDefault();
    if (choix === null) return;
    setValidee(true);
    onDecider(choix === decision.bonne);
  }

  return (
    <form className="cyber-decision" onSubmit={valider} aria-labelledby={`${id}-titre`}>
      <p className="cyber-decision-surtitre" id={`${id}-titre`}>Décision de sécurité</p>
      <fieldset disabled={validee}>
        <legend>{decision.question}</legend>
        {decision.choix.map((texte, i) => {
          const classe = validee && (i === decision.bonne ? ' est-bonne' : i === choix ? ' est-ratee' : '');
          return (
            <label key={texte} className={`cyber-choix${classe || ''}`}>
              <input type="radio" name={`${id}-choix`} value={i} checked={choix === i} onChange={() => setChoix(i)} />
              <span>{texte}</span>
              {validee && i === decision.bonne && <span className="cyber-choix-marque">Bonne réponse</span>}
            </label>
          );
        })}
      </fieldset>
      {!validee ? (
        <button type="submit" className="bouton" disabled={choix === null}>Valider ma décision</button>
      ) : (
        <div ref={retour} tabIndex={-1} className={`cyber-decision-retour${bonne ? ' est-bonne' : ''}`} role="status">
          <p><strong>{bonne ? '✔ Bon réflexe.' : '✘ Pas tout à fait.'}</strong> {decision.explication}</p>
        </div>
      )}
    </form>
  );
}
