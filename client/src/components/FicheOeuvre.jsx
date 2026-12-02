import { useId } from 'react';
import { Link } from 'react-router-dom';
import { anneeTexte, LIBELLES_TYPE, useSalle } from '../stores/musee.js';
import { effacementActif, useReglages } from '../stores/reglages.js';
import { segmentsOeuvre, texteAffiche } from '../utils/lecture.js';
import Planche from './Planche.jsx';
import CreditPhoto from './CreditPhoto.jsx';
import LectureAudio from './LectureAudio.jsx';

// Composant unique de fiche, utilisé pour toutes les œuvres (page Œuvre et visite immersive).
export default function FicheOeuvre({ oeuvre, niveauTitre = 1, commentaire = '', avecPlanche = false, restauration = false }) {
  const salle = useSalle(oeuvre.salle);
  const narrateur = useReglages((s) => s.r.narrateur);
  const facileALire = useReglages((s) => s.r.facileALire);
  const effacement = useReglages(effacementActif);
  const id = useId();
  const Titre = `h${niveauTitre}`;
  const SousTitre = `h${niveauTitre + 1}`;

  return (
    <article className="fiche" style={{ '--salle': salle?.couleur }}>
      {avecPlanche && (
        <div className="fiche-planche">
          <Planche oeuvre={oeuvre} couleur={salle?.couleur} restauration={restauration && effacement} />
        </div>
      )}
      {avecPlanche && <CreditPhoto oeuvre={oeuvre} />}

      <p className="fiche-meta">
        {salle && <Link to={`/salles/${salle.id}`} className="surtitre surtitre-salle">{salle.nom}</Link>}
        <span className="cartel-annee">{anneeTexte(oeuvre)}</span>
        <span className="etiquette">{LIBELLES_TYPE[oeuvre.type]}</span>
      </p>

      <Titre className="fiche-titre">{oeuvre.titre}</Titre>

      {commentaire && (
        <p className="fiche-guide">
          <strong>Le guide dit :</strong> {commentaire}
        </p>
      )}

      <p className="fiche-texte">{texteAffiche(oeuvre, facileALire)}</p>

      {oeuvre.origine2026 && (
        <section className="fiche-bloc" aria-labelledby={`${id}-origine`}>
          <SousTitre id={`${id}-origine`}>
            {oeuvre.type === 'futur' ? 'Origine en 2026' : 'Ce que dit la réalité de 2026'}
          </SousTitre>
          <p>{oeuvre.origine2026}</p>
        </section>
      )}

      {oeuvre.narration && (
        <blockquote className="fiche-souvenir">
          <p className="surtitre">Le souvenir du Voyageur</p>
          <p>« {oeuvre.narration} »</p>
        </blockquote>
      )}

      <LectureAudio
        segments={segmentsOeuvre(oeuvre, { narrateur, facileALire })}
        libelle={narrateur ? 'Écouter le Voyageur' : 'Écouter cette fiche'}
      />

      <section className="fiche-bloc fiche-sources" aria-labelledby={`${id}-sources`}>
        <SousTitre id={`${id}-sources`}>Sources</SousTitre>
        <ul>
          {oeuvre.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                {s.titre}<span className="visuellement-cache"> (nouvel onglet)</span>
              </a>
            </li>
          ))}
        </ul>
        {oeuvre.type === 'futur' && (
          <p className="discret">
            L'année et le contenu de cette œuvre sont imaginés : une anticipation plausible,
            pas une prévision.
          </p>
        )}
      </section>
    </article>
  );
}
