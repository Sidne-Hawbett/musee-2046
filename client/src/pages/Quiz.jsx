import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { create } from 'zustand';
import CreditPhoto from '../components/CreditPhoto.jsx';
import Icone from '../components/Icone.jsx';
import { useTitre } from '../hooks/useTitre.js';
import { useMusee, useOeuvre } from '../stores/musee.js';
import { usePhoto } from '../utils/photo.js';
import { nouvellePartie } from '../utils/quiz.js';
import { ecrireStockage, lireStockage } from '../utils/stockage.js';
import '../styles/quiz.css';

const CLE = 'musee2046.quiz'; // { vues: œuvres des parties récentes, meilleur: score }
const MEMOIRE = 45;
const LETTRES = ['A', 'B', 'C', 'D'];

// La partie en cours reste en mémoire : on la retrouve après être allé voir une fiche.
const usePartie = create(() => ({ partie: null }));

function commencer() {
  const { oeuvres, salles } = useMusee.getState();
  const memoire = lireStockage(CLE, {});
  const vues = Array.isArray(memoire.vues) ? memoire.vues : [];
  const questions = nouvellePartie(oeuvres, salles, vues);
  ecrireStockage(CLE, { ...memoire, vues: [...questions.map((q) => q.oeuvre), ...vues].slice(0, MEMOIRE) });
  usePartie.setState({ partie: { questions, index: 0, reponse: null, valide: false, reponses: [], fini: false } });
}

const messagePour = (score, total) => {
  if (score === total) return 'Parfait : vous êtes un(e) conservateur(trice) du futur !';
  if (score >= total / 2) return 'Bravo, vos souvenirs sont bien restaurés.';
  return 'Revisitez quelques salles pour raviver vos souvenirs.';
};

const compter = (questions, reponses) => reponses.filter((r, i) => r === questions[i].bonne).length;

function Progression({ questions, reponses, index }) {
  return (
    <ol className="quiz-progres" aria-label="Avancement du quiz">
      {questions.map((q, i) => {
        const faite = i < reponses.length;
        const juste = faite && reponses[i] === q.bonne;
        const etat = faite ? (juste ? 'juste' : 'faux') : i === index ? 'courante' : 'a-venir';
        const libelle = { juste: 'réussie', faux: 'manquée', courante: 'en cours', 'a-venir': 'à venir' }[etat];
        return (
          <li key={q.oeuvre} className={`quiz-pas quiz-pas-${etat}`} aria-current={etat === 'courante' ? 'step' : undefined}>
            <span aria-hidden="true">{juste ? '✔' : faite ? '✘' : i + 1}</span>
            <span className="visuellement-cache">Question {i + 1} : {libelle}</span>
          </li>
        );
      })}
    </ol>
  );
}

// Après la réponse : l'explication, la photo de l'œuvre et le lien vers sa fiche.
function Retour({ question, juste }) {
  const oeuvre = useOeuvre(question.oeuvre);
  const photo = usePhoto(oeuvre);
  return (
    <div className={`quiz-retour ${juste ? 'quiz-retour-juste' : 'quiz-retour-faux'}${photo ? '' : ' quiz-retour-seul'}`}>
      {photo && (
        <figure className="quiz-photo">
          <img src={photo.src} alt={photo.alt} />
          <figcaption><CreditPhoto oeuvre={oeuvre} /></figcaption>
        </figure>
      )}
      <div className="quiz-explication">
        <p className="quiz-verdict">{juste ? '✔ Bonne réponse !' : '✘ Pas tout à fait.'}</p>
        {!juste && <p>La bonne réponse : <strong>{question.bonne}</strong></p>}
        <p>{question.explication}</p>
        {oeuvre && (
          <p><Link to={`/oeuvres/${oeuvre.id}`} className="lien-fleche">Voir la fiche <Icone nom="fleche" taille={16} /></Link></p>
        )}
      </div>
    </div>
  );
}

function Question({ partie }) {
  const { questions, index, reponse, valide, reponses } = partie;
  const question = questions[index];
  const titre = useRef(null);
  const premiere = useRef(true);
  const maj = (changement) => usePartie.setState({ partie: { ...partie, ...changement } });

  // À chaque nouvelle question, le focus revient sur son énoncé.
  useEffect(() => {
    if (premiere.current) {
      premiere.current = false;
      return;
    }
    titre.current?.focus();
  }, [index]);

  function soumettre(e) {
    e.preventDefault();
    if (!valide) {
      if (reponse !== null) maj({ valide: true, reponses: [...reponses, reponse] });
    } else if (index === questions.length - 1) maj({ fini: true });
    else maj({ index: index + 1, reponse: null, valide: false });
  }

  return (
    <section className="quiz-carte" aria-labelledby="question">
      <div className="quiz-tete">
        <p className="quiz-theme">{question.theme}</p>
        <p className="quiz-compte">Question {index + 1} sur {questions.length} · Score {compter(questions, reponses)}</p>
      </div>
      <Progression questions={questions} reponses={reponses} index={index} />

      <form onSubmit={soumettre} key={question.oeuvre}>
        <fieldset disabled={valide}>
          <legend id="question" ref={titre} tabIndex={-1}>{question.q}</legend>
          <div className="quiz-choix">
            {question.choix.map((c, i) => {
              const juste = valide && c === question.bonne;
              const faux = valide && c === reponse && !juste;
              return (
                <label key={c} className={`quiz-option${juste ? ' quiz-option-juste' : ''}${faux ? ' quiz-option-fausse' : ''}`}>
                  <input type="radio" name="reponse" checked={reponse === c} onChange={() => maj({ reponse: c })} />
                  <span className="quiz-lettre" aria-hidden="true">{LETTRES[i]}</span>
                  <span className="quiz-libelle">{c}</span>
                  {juste && <span className="quiz-marque">✔ Bonne réponse</span>}
                  {faux && <span className="quiz-marque">✘ Votre choix</span>}
                </label>
              );
            })}
          </div>
        </fieldset>

        <div role="status">{valide && <Retour question={question} juste={reponse === question.bonne} />}</div>

        <div className="quiz-actions">
          <button type="submit" className="bouton bouton-principal" disabled={reponse === null}>
            {!valide ? 'Valider ma réponse' : index === questions.length - 1 ? 'Voir mon score' : 'Question suivante'}
          </button>
          {reponse === null && <p className="quiz-aide">Choisissez une réponse pour continuer.</p>}
        </div>
      </form>
    </section>
  );
}

function Bilan({ partie }) {
  const { questions, reponses } = partie;
  const score = compter(questions, reponses);
  const titre = useRef(null);
  const ancien = useRef(lireStockage(CLE, {}).meilleur ?? 0);

  useEffect(() => {
    titre.current?.focus();
    const memoire = lireStockage(CLE, {});
    if (score > (memoire.meilleur ?? 0)) ecrireStockage(CLE, { ...memoire, meilleur: score });
  }, [score]);

  return (
    <section className="quiz-carte quiz-bilan" aria-labelledby="score">
      <h2 id="score" ref={titre} tabIndex={-1}>
        <span className="quiz-score-libelle">Votre score</span>{' '}
        <span className="quiz-score">{score} / {questions.length}</span>
      </h2>
      <p className="chapeau">{messagePour(score, questions.length)}</p>
      <p className="quiz-aide">Meilleur score sur cet appareil : {Math.max(score, ancien.current)} / {questions.length}</p>

      <ol className="quiz-recap">
        {questions.map((q, i) => {
          const juste = reponses[i] === q.bonne;
          return (
            <li key={q.oeuvre} className={juste ? 'quiz-recap-juste' : 'quiz-recap-faux'}>
              <span className="quiz-recap-marque" aria-hidden="true">{juste ? '✔' : '✘'}</span>
              <div>
                <p className="quiz-recap-question">{q.q}</p>
                <p><span className="visuellement-cache">{juste ? 'Réussie. ' : 'Manquée. '}</span>Réponse : {q.bonne}</p>
                <p><Link to={`/oeuvres/${q.oeuvre}`}>Voir la fiche<span className="visuellement-cache"> liée à la question {i + 1}</span></Link></p>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="quiz-actions">
        <button type="button" className="bouton bouton-principal" onClick={commencer}>Nouveau quiz</button>
        <Link to="/coup-de-coeur" className="bouton">Voter pour mon œuvre préférée</Link>
        <Link to="/frise" className="bouton">Retourner à la frise</Link>
      </div>
    </section>
  );
}

export default function Quiz() {
  useTitre('Quiz de sortie');
  const partie = usePartie((s) => s.partie);
  const pret = useMusee((s) => s.etat === 'pret');

  useEffect(() => {
    if (pret && !usePartie.getState().partie) commencer();
  }, [pret]);

  return (
    <div className="conteneur page quiz-page">
      <header className="quiz-entete">
        <h1>Quiz de sortie</h1>
        <p>Cinq questions tirées au hasard dans le musée, différentes d'une partie à l'autre.</p>
        {partie && !partie.fini && (
          <button type="button" className="quiz-relancer" onClick={commencer}>Changer de questions</button>
        )}
      </header>
      {partie && (partie.fini ? <Bilan partie={partie} /> : <Question partie={partie} />)}
    </div>
  );
}
