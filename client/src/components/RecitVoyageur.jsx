import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMusee } from '../stores/musee.js';
import { useMemoire, useProgression } from '../stores/memoire.js';
import { dansEpoque } from '../stores/epoque.js';
import { mouvementReduitEffectif, useReglages } from '../stores/reglages.js';
import LectureAudio from './LectureAudio.jsx';
import Icone from './Icone.jsx';

// Une présence, pas un visage : un contour d'épaules et de capuche, et le cercle du temps.
function Silhouette() {
  return (
    <svg className="voyageur-silhouette" viewBox="0 0 96 96" aria-hidden="true" focusable="false">
      <circle cx="48" cy="48" r="45" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 6" />
      <path fill="currentColor" d="M48 17c-12.5 0-20 9.500-20 22 0 8 2.5 14 7 18-10 3.500-17 10-20 20a45 45 0 0 0 66 0c-3-10-10-16.500-20-20 4.500-4 7-10 7-18 0-12.500-7.500-22-20-22Z" />
    </svg>
  );
}

/*
 * Le premier chapitre : les phrases d'introduction viennent une à une (« Suite », ou au fil de
 * la lecture à voix haute, jamais lancée d'office). La phrase lue est surlignée comme un
 * sous-titre. En mouvement réduit, tout le texte est là d'emblée.
 */
function Chapitre({ lignes }) {
  const reduit = useReglages(mouvementReduitEffectif);
  const [ouvertes, setOuvertes] = useState(1);
  const [lecture, setLecture] = useState({ courant: -1, etat: 'arret' });
  const suite = useRef(false);
  const appel = useRef(null);
  const montrees = reduit ? lignes.length : Math.min(lignes.length, Math.max(ouvertes, lecture.courant + 1));
  const finie = montrees === lignes.length;

  const suivre = useCallback((l) => {
    setLecture(l);
    if (l.courant >= 0) setOuvertes((n) => Math.max(n, l.courant + 1));
  }, []);

  // Le bouton « Suite » disparaît après la dernière phrase : le focus passe à l'appel.
  useEffect(() => {
    if (finie && suite.current) appel.current?.focus();
    suite.current = false;
  }, [finie]);

  return (
    <div className="chapitre">
      <div className="chapitre-texte" aria-live={lecture.etat === 'arret' ? 'polite' : 'off'}>
        {lignes.slice(0, montrees).map((ligne, i) => (
          <p key={ligne} aria-current={i === lecture.courant ? 'true' : undefined}>
            <span>{ligne}</span>
          </p>
        ))}
      </div>

      <div className="chapitre-commandes">
        {!finie && lecture.etat === 'arret' && (
          <button
            type="button"
            className="bouton"
            onClick={() => {
              suite.current = true;
              setOuvertes(montrees + 1);
            }}
          >
            Suite <Icone nom="fleche" taille={18} />
            <span className="visuellement-cache"> (phrase {montrees + 1} sur {lignes.length})</span>
          </button>
        )}
        <LectureAudio segments={lignes} libelle="Écouter le récit" onSuivi={suivre} />
      </div>

      {finie && (
        <p className="chapitre-appel">
          <Link ref={appel} to="/visite" className="bouton bouton-principal">
            Aidez-moi : entrer dans le musée <Icone nom="fleche" taille={18} />
          </Link>
        </p>
      )}
    </div>
  );
}

// La ponctuation double ne passe pas seule à la ligne dans les cartes étroites.
const insecables = (texte) => texte.replace(/ ([:;!?])/g, '\u00a0$1');

/* Le journal : l'histoire avance avec la visite. */
function Journal({ recit }) {
  const epoques = useMusee((s) => s.epoques);
  const oeuvres = useMusee((s) => s.oeuvres);
  const visitees = useMemoire((s) => s.visitees);
  const { nombre, total } = useProgression();

  const pages = [
    ...epoques.filter((e) => e.narration).map((e) => ({
      cle: e.id,
      titre: e.nom,
      texte: e.narration,
      ouverte: oeuvres.some((o) => visitees.has(o.id) && dansEpoque(o, e)),
      condition: 'Visitez une œuvre de cette époque.',
    })),
    ...(recit.journal ?? []).map((l) => ({
      cle: `seuil-${l.seuil}`,
      titre: `${l.seuil} % retrouvés`,
      texte: l.texte,
      ouverte: total > 0 && nombre * 100 >= l.seuil * total,
      condition: `Restaurez ${Math.ceil((l.seuil * total) / 100)} œuvres.`,
    })),
    {
      cle: 'fin',
      titre: 'Tout est revenu',
      texte: recit.fin,
      ouverte: total > 0 && nombre === total,
      condition: `Restaurez les ${total} œuvres.`,
    },
  ];
  const retrouvees = pages.filter((p) => p.ouverte).length;

  return (
    <section className="journal" aria-labelledby="titre-journal">
      <div className="journal-tete">
        <h3 id="titre-journal">Journal du Voyageur</h3>
        <p>
          <strong>{nombre} souvenir{nombre > 1 ? 's' : ''} restauré{nombre > 1 ? 's' : ''} sur {total}</strong>
          {' '}· {retrouvees} page{retrouvees > 1 ? 's' : ''} sur {pages.length}
        </p>
      </div>
      <ol className="journal-pages">
        {pages.map((p) => (
          <li key={p.cle} className={p.ouverte ? 'journal-page' : 'journal-page journal-effacee'}>
            <h4>{p.titre}</h4>
            {p.ouverte
              ? <p className="journal-souvenir">«&nbsp;{insecables(p.texte)}&nbsp;»</p>
              : <><p>Souvenir effacé…</p><p className="journal-condition">{p.condition}</p></>}
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function RecitVoyageur() {
  const recit = useMusee((s) => s.recit);
  if (!recit.intro.length) return null;
  return (
    <section className="bande" aria-labelledby="titre-recit">
      <div className="conteneur">
        <div className="voyageur">
          <Silhouette />
          <div>
            <h2 id="titre-recit">Le Voyageur raconte</h2>
            <p>Le Voyageur, revenu de 2046</p>
          </div>
        </div>
        <Chapitre lignes={recit.intro} />
        <Journal recit={recit} />
      </div>
    </section>
  );
}
