import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTitre } from '../hooks/useTitre.js';

// Quiz de sortie : 5 questions de culture générale sur la visite, uniquement des choix.
const QUESTIONS = [
  {
    q: "Quelle réaction a produit plus d'énergie qu'elle n'en a reçu au laboratoire NIF en 2022 ?",
    choix: ['La fission', 'La fusion', 'La combustion', 'La photosynthèse'],
    bonne: 1,
    explication: "L'« ignition » de fusion a libéré 3,15 MJ pour 2,05 MJ apportés par les lasers.",
  },
  {
    q: "Qui a reçu le prix Nobel de la paix en 2006 pour le microcrédit ?",
    choix: ['Muhammad Yunus', 'Barack Obama', 'Malala Yousafzai', 'Al Gore'],
    bonne: 0,
    explication: "Muhammad Yunus et la Grameen Bank, au Bangladesh.",
  },
  {
    q: 'Que fait un vaccin à ARN messager ?',
    choix: [
      'Il injecte le virus entier',
      'Il donne à nos cellules la recette d\'une protéine du virus',
      'Il remplace notre ADN',
      'Il tue directement le virus',
    ],
    bonne: 1,
    explication: "Nos cellules fabriquent une protéine inoffensive du virus et entraînent ainsi l'immunité.",
  },
  {
    q: "Quel engin a réalisé en 2021 le premier vol motorisé sur une autre planète ?",
    choix: ['Perseverance', 'Ingenuity', 'Curiosity', 'Voyager'],
    bonne: 1,
    explication: "Ingenuity, un hélicoptère de 1,8 kg, a volé 72 fois sur Mars.",
  },
  {
    q: "Dans le musée, quelle invention de la science-fiction reste impossible pour un humain ?",
    choix: ['Le visiophone', 'Le taxi volant', 'La téléportation', "L'appel vidéo"],
    bonne: 2,
    explication: "On sait téléporter l'état d'une particule, pas un être humain.",
  },
];

const messagePour = (score) => {
  if (score === 5) return 'Parfait : vous êtes un(e) conservateur(trice) du futur !';
  if (score >= 3) return 'Bravo, vos souvenirs sont bien restaurés.';
  return 'Revisitez quelques salles pour raviver vos souvenirs.';
};

const DEPART = { index: 0, reponse: null, valide: false, score: 0, fini: false };

export default function Quiz() {
  useTitre('Quiz de sortie');
  const [etat, setEtat] = useState(DEPART);
  const { index, reponse, valide, score, fini } = etat;
  const question = QUESTIONS[index];

  function soumettre(e) {
    e.preventDefault();
    if (!valide) {
      if (reponse === null) return;
      setEtat({ ...etat, valide: true, score: score + (reponse === question.bonne ? 1 : 0) });
    } else if (index === QUESTIONS.length - 1) {
      setEtat({ ...etat, fini: true });
    } else {
      setEtat({ ...etat, index: index + 1, reponse: null, valide: false });
    }
  }

  return (
    <div className="conteneur page etroit">
      <p className="surtitre">Avant de partir</p>
      <h1>Quiz de sortie</h1>

      {!fini ? (
        <section className="quiz" aria-labelledby="question">
          <p className="surtitre">Question {index + 1} sur {QUESTIONS.length}</p>
          <form onSubmit={soumettre}>
            <fieldset disabled={valide}>
              <legend id="question">{question.q}</legend>
              {question.choix.map((c, i) => {
                const juste = valide && i === question.bonne;
                const faux = valide && i === reponse && !juste;
                return (
                  <label key={c} className={`reponse${juste ? ' reponse-juste' : ''}${faux ? ' reponse-fausse' : ''}`}>
                    <input type="radio" name="reponse" checked={reponse === i} onChange={() => setEtat({ ...etat, reponse: i })} />
                    <span>{c}</span>
                    {juste && <span className="reponse-marque">✔ Bonne réponse</span>}
                    {faux && <span className="reponse-marque">✘ Votre choix</span>}
                  </label>
                );
              })}
            </fieldset>

            <div role="status">
              {valide && (
                <p className="quiz-retour">
                  <strong>{reponse === question.bonne ? '✔ Bonne réponse !' : '✘ Pas tout à fait.'}</strong>{' '}
                  {question.explication}
                </p>
              )}
            </div>

            <button type="submit" className="bouton bouton-principal" disabled={reponse === null}>
              {!valide ? 'Valider ma réponse' : index === QUESTIONS.length - 1 ? 'Voir mon score' : 'Question suivante'}
            </button>
          </form>
        </section>
      ) : (
        <section className="quiz" aria-labelledby="score">
          <h2 id="score">Votre score : {score} / {QUESTIONS.length}</h2>
          <p className="chapeau">{messagePour(score)}</p>
          <div className="actions">
            <button type="button" className="bouton bouton-principal" onClick={() => setEtat(DEPART)}>Rejouer</button>
            <Link to="/coup-de-coeur" className="bouton">Voter pour mon œuvre préférée</Link>
            <Link to="/frise" className="bouton">Retourner à la frise</Link>
          </div>
        </section>
      )}
    </div>
  );
}
