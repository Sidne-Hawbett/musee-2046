import { Link } from 'react-router-dom';
import { anneeTexte, useMusee } from '../stores/musee.js';
import { useTitre } from '../hooks/useTitre.js';
import { LigneCredit } from '../components/CreditPhoto.jsx';
import { aUnCredit, FOND_SITE } from '../utils/photo.js';
import LectureAudio from '../components/LectureAudio.jsx';

export default function APropos() {
  useTitre('À propos');
  const etat = useMusee((s) => s.etat);
  const oeuvres = useMusee((s) => s.oeuvres);
  const epoques = useMusee((s) => s.epoques);
  const salles = useMusee((s) => s.salles);
  const recit = useMusee((s) => s.recit);
  // Crédits des photos de décor présentes, même quand le contraste élevé les masque.
  const decors = [
    ...epoques.map((e) => ({ ...e, cle: `epoque-${e.id}`, prefixe: `Époque « ${e.nom} »` })),
    ...salles.map((s) => ({ ...s, cle: `salle-${s.id}`, prefixe: `Salle ${s.nom}` })),
  ].filter((d) => d.photo && aUnCredit(d));

  return (
    <div className="conteneur page etroit prose">
      <h1>À propos du Musée 2046</h1>

      <section aria-labelledby="concept">
        <h2 id="concept">Le concept</h2>
        <p>
          Dans le récit de la Nuit de l'Info 2026, une IA nous a projetés en 2046. De retour en
          2026, nous devons créer « notre musée des réussites de l'Humanité » avant que nos
          souvenirs du futur ne s'effacent.
        </p>
        <p>
          Notre parti pris : le futur exposé est une <strong>anticipation plausible</strong>, pas
          de la science-fiction de cinéma. Chaque invention de 2046 part d'une technologie réelle
          de 2026, citée avec sa source. Les années du futur, elles, sont fictives.
        </p>
      </section>

      {recit.intro.length > 0 && (
        <section aria-labelledby="recit">
          <h2 id="recit">Le récit du Voyageur</h2>
          <blockquote>{recit.intro.map((p) => <p key={p}>{p}</p>)}</blockquote>
          <LectureAudio segments={recit.intro} libelle="Écouter le Voyageur" />
        </section>
      )}

      <section aria-labelledby="visite">
        <h2 id="visite">Comment visiter</h2>
        <p>
          Les œuvres que vous n'avez pas encore ouvertes apparaissent en sépia. Les ouvrir les
          restaure et fait monter la jauge de mémoire jusqu'à 100 %.
        </p>
        <p>
          Dans la visite, le cadran du temps règle l'époque du musée, de 2006 à 2046 ; sur la
          collection, les époques au-dessus de l'axe font de même. L'époque choisie change la photo
          d'accueil et l'accent, emmène la visite à sa première œuvre et préremplit la recherche.
          Arrêté sur une année, le cadran en donne le titre et mène à ses œuvres.
        </p>
      </section>

      <section aria-labelledby="equipe">
        <h2 id="equipe">L'équipe</h2>
        <p>Un seul participant a conçu, développé, rédigé et testé ce musée pendant la nuit : Mohamed Mahmoud Hawbett.</p>
      </section>

      <section aria-labelledby="images">
        <h2 id="images">Images</h2>
        <p>
          Les photos affichées sont libres de droits et créditées sous chaque fiche, avec leur
          licence et leur source ; certaines sont recadrées dans leur cadre, et l'ambiance des époques
          les teinte à l'affichage (réglage à désactiver dans le panneau d'accessibilité). Si une photo
          manque, une tuile unie avec l'année la remplace. Les films ne sont cités que par leur titre, sans reprendre d'images
          tirées de ces films.
        </p>
      </section>

      <section aria-labelledby="decors">
        <h2 id="decors">Photos de fond</h2>
        <ul className="liste-nue">
          <li><LigneCredit image={FOND_SITE.image} prefixe={FOND_SITE.nom} /></li>
          {decors.map((d) => (
            <li key={d.cle}><LigneCredit image={d.image} prefixe={d.prefixe} /></li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="sources">
        <h2 id="sources">Sources des œuvres</h2>
        <p>Chaque œuvre réelle et chaque « origine en 2026 » s'appuie sur au moins une source.</p>
        <details>
          <summary>Les sources des {oeuvres.length} œuvres</summary>
        {etat !== 'pret' ? (
          <p role="status">Chargement…</p>
        ) : (
          <ul className="liste-nue liste-sources">
            {oeuvres.map((o) => (
              <li key={o.id}>
                <h3>
                  <Link to={`/oeuvres/${o.id}`}>{o.titre}</Link>{' '}
                  <span className="discret">({anneeTexte(o)})</span>
                </h3>
                <ul>
                  {o.sources.map((s) => (
                    <li key={s.url}>
                      <a href={s.url} target="_blank" rel="noopener noreferrer">
                        {s.titre}<span className="visuellement-cache"> (nouvel onglet)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
        </details>
      </section>

      <section aria-labelledby="technique">
        <h2 id="technique">Sous le capot</h2>
        <p>
          React, Vite, Zustand, React Router côté interface ; Node.js, Express et SQLite côté
          serveur. Pour la visite, aucun compte, aucun cookie, aucune donnée personnelle : seuls
          vos réglages et votre progression sont gardés dans votre navigateur. Seule la personne
          propriétaire du musée a un compte, pour en tenir le contenu. Code sous licence MIT.
        </p>
        <p><Link to="/accessibilite">Lire la déclaration d'accessibilité</Link></p>
      </section>
    </div>
  );
}
