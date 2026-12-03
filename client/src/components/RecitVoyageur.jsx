import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMusee } from '../stores/musee.js';
import { useMemoire, useProgression } from '../stores/memoire.js';
import { dansEpoque } from '../stores/epoque.js';
import { mouvementReduitEffectif, useReglages } from '../stores/reglages.js';
import LectureAudio from './LectureAudio.jsx';
import Icone from './Icone.jsx';

// Une présence, pas un visage : un marcheur de profil, capuche et long manteau, dans le cadran
// des années. Seule son écharpe, qui file derrière lui, prend la couleur de l'époque.
function Silhouette() {
  return (
    <svg className="voyageur-silhouette" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <circle cx="60" cy="60" r="57" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="0.8 8.154" opacity="0.5" />
      <g fill="currentColor">
        <path d="M66 19c-10.500 0-17 7.500-16.500 17 .3 5.500 2.500 9.500 6 12.500h15.500c-2.500-1.800-4-4-4.200-6.500 5.700-.5 10.200-4 11.200-9.500 1.500-8-3.500-13.500-12-13.500Z" />
        <path d="M56 51c-6.500 4.500-9.500 14-12 25L37 95h17l7.500-16 2.500 16h19c-1.500-13-3.500-25-6.500-33.500-2-6-5-9.500-8.500-10.500Z" />
        <path d="M46 97l-6.500 13h6.500l9-13ZM68 97l7 13h7l-6.500-13Z" />
      </g>
      <g className="voyageur-echarpe" fill="none" strokeLinecap="round">
        <path d="M62 51.500C51 52.500 43 44.500 32 47.500c-5.500 1.500-8.500 5.500-15 4.500" strokeWidth="3.2" />
        <path d="M58 55c-10 2.500-15 11-27 10.500" strokeWidth="1.4" />
      </g>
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
          {' '}· <span className="journal-compte">{retrouvees} page{retrouvees > 1 ? 's' : ''} sur {pages.length}</span>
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
        <div className="recit">
          <div className="voyageur">
            <Silhouette />
            <div>
              <h2 id="titre-recit">Le Voyageur raconte</h2>
              <p>Le Voyageur, revenu de 2046</p>
            </div>
          </div>
          <Chapitre lignes={recit.intro} />
        </div>
        <Journal recit={recit} />
      </div>
    </section>
  );
}
