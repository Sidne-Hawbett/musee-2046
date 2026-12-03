import { useId } from 'react';
import { Link } from 'react-router-dom';
import { anneeTexte, LIBELLES_TYPE, trouverOeuvre, useMusee, useSalle } from '../stores/musee.js';
import { effacementActif, useReglages } from '../stores/reglages.js';
import { segmentsOeuvre, texteAffiche } from '../utils/lecture.js';
import Planche from './Planche.jsx';
import CreditPhoto from './CreditPhoto.jsx';
import LectureAudio from './LectureAudio.jsx';

// La première phrase sert de chapeau ; le reste suit en texte courant.
function couperChapeau(texte) {
  const phrase = /^.{40,}?(?<!\b\p{Lu})[.!?…](?:\s*»)?(?=\s+[\p{Lu}«])/su.exec(texte)?.[0];
  return phrase ? [phrase, texte.slice(phrase.length).trim()] : [texte, ''];
}

// Composant unique de fiche, utilisé pour toutes les œuvres (page Œuvre et visite immersive).
export default function FicheOeuvre({ oeuvre, niveauTitre = 1, commentaire = '', avecPlanche = false, restauration = false }) {
  const salle = useSalle(oeuvre.salle);
  const oeuvres = useMusee((s) => s.oeuvres);
  const lier = (ids) => ids.map((i) => trouverOeuvre(oeuvres, i)).filter(Boolean);
  const suites = lier(oeuvre.meneA?.oeuvres ?? []);
  const [avant] = lier(oeuvre.suiteDe ? [oeuvre.suiteDe] : []);
  const narrateur = useReglages((s) => s.r.narrateur);
  const facileALire = useReglages((s) => s.r.facileALire);
  const effacement = useReglages(effacementActif);
  const id = useId();
  const [chapeau, suite] = couperChapeau(texteAffiche(oeuvre, facileALire));
  const Titre = `h${niveauTitre}`;
  const SousTitre = `h${niveauTitre + 1}`;

  return (
    <article className="fiche">
      {avecPlanche && (
        <div className="fiche-planche">
          <Planche oeuvre={oeuvre} couleur={salle?.couleur} restauration={restauration && effacement} />
        </div>
      )}
      {avecPlanche && <CreditPhoto oeuvre={oeuvre} />}

      <p className="fiche-meta">
        {anneeTexte(oeuvre)}
        {oeuvre.type !== 'reel' && <> · {LIBELLES_TYPE[oeuvre.type]}</>}
        {salle && <> · <Link to={`/salles/${salle.id}`}>{salle.nom}</Link></>}
      </p>
      <Titre className="fiche-titre">{oeuvre.titre}</Titre>

      {commentaire && (
        <p className="fiche-guide">
          <strong>Le guide dit :</strong> {commentaire}
        </p>
      )}

      <p className="fiche-chapeau">{chapeau}</p>
      {suite && <p className="fiche-texte">{suite}</p>}

      <LectureAudio
        segments={segmentsOeuvre(oeuvre, { narrateur, facileALire })}
        libelle={narrateur ? 'Écouter le Voyageur' : 'Écouter cette fiche'}
      />

      {oeuvre.narration && (
        <blockquote className="fiche-souvenir">
          <p className="surtitre">Le souvenir du Voyageur</p>
          <p>« {oeuvre.narration} »</p>
        </blockquote>
      )}

      {oeuvre.origine2026 && (
        <section className="fiche-bloc" aria-labelledby={`${id}-origine`}>
          <SousTitre id={`${id}-origine`}>
            {oeuvre.type === 'futur' ? 'Origine en 2026' : 'Ce que dit la réalité de 2026'}
          </SousTitre>
          <p>{oeuvre.origine2026}</p>
        </section>
      )}

      {suites.length > 0 && (
        <section className="fiche-bloc" aria-labelledby={`${id}-suites`}>
          <SousTitre id={`${id}-suites`}>Ce que cela a préparé</SousTitre>
          <p>{oeuvre.meneA.note}</p>
          <ul>
            {suites.map((o) => <li key={o.id}><Link to={`/oeuvres/${o.id}`}>{o.titre}</Link> ({anneeTexte(o)})</li>)}
          </ul>
        </section>
      )}

      {avant && (
        <p>Dans le prolongement de <Link to={`/oeuvres/${avant.id}`}>{avant.titre}</Link> ({anneeTexte(avant)}).</p>
      )}

      {oeuvre.type === 'futur' && (
        <p className="discret">
          L'année et le contenu de cette œuvre sont imaginés : une anticipation plausible,
          pas une prévision.
        </p>
      )}

      <details className="fiche-bloc fiche-sources">
        <summary>Sources ({oeuvre.sources.length})</summary>
        <ul>
          {oeuvre.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                {s.titre}<span className="visuellement-cache"> (nouvel onglet)</span>
              </a>
            </li>
          ))}
        </ul>
      </details>
    </article>
  );
}
