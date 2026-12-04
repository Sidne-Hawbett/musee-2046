import { useEffect, useId, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { anneeTexte, LIBELLES_TYPE, oeuvresDeSalle, trouverOeuvre, useMusee, useOeuvre, useSalle } from '../stores/musee.js';
import { useMemoire } from '../stores/memoire.js';
import { effacementActif, useReglages } from '../stores/reglages.js';
import { useTitre } from '../hooks/useTitre.js';
import { useEreVue } from '../stores/epoque.js';
import { segmentsOeuvre, texteAffiche } from '../utils/lecture.js';
import { useDecor, usePhoto } from '../utils/photo.js';
import Planche from '../components/Planche.jsx';
import CreditPhoto from '../components/CreditPhoto.jsx';
import LectureAudio from '../components/LectureAudio.jsx';
import Icone from '../components/Icone.jsx';

// La première phrase sert de citation d'accroche ; le reste suit en texte courant.
function couperChapeau(texte) {
  const phrase = /^.{40,}?(?<!\b\p{Lu})[.!?…](?:\s*»)?(?=\s+[\p{Lu}«])/su.exec(texte)?.[0];
  return phrase ? [phrase, texte.slice(phrase.length).trim()] : [texte, ''];
}

// Fenêtre glissante de 3 vignettes centrées autour de l'œuvre courante.
function fenetreVignettes(liste, i, taille = 3) {
  if (liste.length <= taille) return liste;
  const debut = Math.max(0, Math.min(liste.length - taille, i - Math.floor(taille / 2)));
  return liste.slice(debut, debut + taille);
}

function OndesDecoratives() {
  return (
    <svg className="vitrine-ondes" viewBox="0 0 1200 680" preserveAspectRatio="none" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="0.75">
        <path d="M-40,560 C180,480 260,640 480,590 C690,545 880,690 1240,580" />
        <path d="M-40,585 C190,505 275,655 495,608 C710,565 895,705 1240,602" />
        <path d="M-40,610 C205,530 290,670 510,626 C730,585 910,720 1240,624" />
        <path d="M760,-20 C910,95 1030,45 1240,145" />
        <path d="M790,-20 C935,105 1050,60 1240,165" />
      </g>
    </svg>
  );
}

function Page({ oeuvre }) {
  useEreVue(oeuvre);
  const salle = useSalle(oeuvre.salle);
  const oeuvres = useMusee((s) => s.oeuvres);
  const effacement = useReglages(effacementActif);
  const narrateur = useReglages((s) => s.r.narrateur);
  const facileALire = useReglages((s) => s.r.facileALire);
  const decor = useDecor(salle);
  const photo = usePhoto(oeuvre);
  const idBase = useId();

  // Première ouverture ? On le note avant de restaurer, pour animer la restauration.
  const [premiere] = useState(() => !useMemoire.getState().visitees.has(oeuvre.id));
  const [onglet, setOnglet] = useState('recit');

  // Ouvrir une fiche restaure le souvenir.
  useEffect(() => {
    useMemoire.getState().visiter(oeuvre.id);
  }, [oeuvre.id]);

  const lier = (ids) => ids.map((id) => trouverOeuvre(oeuvres, id)).filter(Boolean);
  const suites = lier(oeuvre.meneA?.oeuvres ?? []);
  const [avant] = lier(oeuvre.suiteDe ? [oeuvre.suiteDe] : []);
  const [chapeau, suite] = couperChapeau(texteAffiche(oeuvre, facileALire));

  // Onglets éditoriaux (style Quote / Statue / Stoicism / History)
  const onglets = [
    { id: 'recit', label: 'Récit' },
    oeuvre.narration && { id: 'voyageur', label: 'Le Voyageur' },
    (oeuvre.origine2026 || suites.length > 0 || avant) && { id: 'origine', label: oeuvre.type === 'futur' ? 'Origine 2026' : 'Contexte' },
    oeuvre.sources?.length > 0 && { id: 'sources', label: `Sources (${oeuvre.sources.length})` },
  ].filter(Boolean);

  // Carrousel des œuvres de la même salle
  const liste = oeuvresDeSalle(oeuvres, oeuvre.salle);
  const index = liste.findIndex((o) => o.id === oeuvre.id);
  const precedente = liste[index - 1];
  const suivante = liste[index + 1];
  const vignettes = fenetreVignettes(liste, index, 3);
  const progression = liste.length > 0 ? ((index + 1) / liste.length) * 100 : 100;
  const fondCercle = decor ?? photo?.src;

  return (
    <div className="vitrine-ecran">
      <div className="vitrine-rayon" aria-hidden="true" />
      <div className="conteneur vitrine-page">
        <nav className="fil-ariane vitrine-fil" aria-label="Fil d'Ariane">
        <ol>
          <li><Link to="/salles">Salles</Link></li>
          {salle && <li><Link to={`/salles/${salle.id}`}>{salle.nom}</Link></li>}
          <li aria-current="page">{oeuvre.titre}</li>
        </ol>
      </nav>

      <article className="vitrine" style={{ '--teinte': salle?.couleur }}>
        <OndesDecoratives />

        {/* Grand médaillon circulaire décoratif en arrière-plan à gauche */}
        <div className="vitrine-decor" aria-hidden="true">
          <div className="vitrine-orbite" />
          <div className="vitrine-cercle">
            {fondCercle && (
              <div className="vitrine-cercle-fond" style={{ '--image': `url("${fondCercle}")` }} />
            )}
            <div className="vitrine-cercle-voile" />
          </div>
        </div>

        {/* Colonne 1 : contexte éditorial AU-DESSUS du cercle (toujours lisible) */}
        <aside className="vitrine-contexte" aria-label="Repères de l'œuvre">
          <span className="vitrine-badge">
            {anneeTexte(oeuvre)}
            {oeuvre.type !== 'reel' ? ` · ${LIBELLES_TYPE[oeuvre.type]}` : ''}
          </span>
          {salle && (
            <>
              <p className="vitrine-contexte-texte">{salle.sousTitre}</p>
              <Link to={`/salles/${salle.id}`} className="vitrine-contexte-lien">
                Salle {salle.nom}
              </Link>
            </>
          )}
        </aside>

        {/* Colonne 2 : visuel principal flottant sur la bordure du cercle */}
        <div className="vitrine-heros">
          <div className="vitrine-heros-cadre">
            <Planche oeuvre={oeuvre} couleur={salle?.couleur} restauration={premiere && effacement} />
          </div>
          <CreditPhoto oeuvre={oeuvre} />
        </div>

        {/* Colonne 3 : onglets, titre sérif, contenu éditorial et carrousel */}
        <div className="vitrine-contenu">
          <div className="vitrine-onglets" role="tablist" aria-label="Sections de l'œuvre">
            {onglets.map((tab) => (
              <button
                key={tab.id}
                id={`${idBase}-tab-${tab.id}`}
                type="button"
                role="tab"
                className="vitrine-onglet"
                aria-selected={onglet === tab.id}
                aria-controls={`${idBase}-panel-${tab.id}`}
                onClick={() => setOnglet(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <h1 className="vitrine-titre">{oeuvre.titre}</h1>

          {onglet === 'recit' && (
            <div
              id={`${idBase}-panel-recit`}
              role="tabpanel"
              aria-labelledby={`${idBase}-tab-recit`}
              className="vitrine-panneau"
            >
              <p className="vitrine-citation">« {chapeau} »</p>
              {suite && <p className="vitrine-texte">{suite}</p>}
              {oeuvre.type === 'futur' && (
                <p className="vitrine-note">
                  L'année et le contenu de cette œuvre sont imaginés : une anticipation plausible, pas une prévision.
                </p>
              )}
            </div>
          )}

          {onglet === 'voyageur' && oeuvre.narration && (
            <div
              id={`${idBase}-panel-voyageur`}
              role="tabpanel"
              aria-labelledby={`${idBase}-tab-voyageur`}
              className="vitrine-panneau"
            >
              <p className="vitrine-citation">« {oeuvre.narration} »</p>
              <p className="vitrine-note">Souvenir confié par le Voyageur, visiteur venu de 2046.</p>
            </div>
          )}

          {onglet === 'origine' && (
            <div
              id={`${idBase}-panel-origine`}
              role="tabpanel"
              aria-labelledby={`${idBase}-tab-origine`}
              className="vitrine-panneau"
            >
              {oeuvre.origine2026 && (
                <p className="vitrine-citation">{oeuvre.origine2026}</p>
              )}
              {avant && (
                <p className="vitrine-texte">
                  Dans le prolongement de <Link to={`/oeuvres/${avant.id}`}>{avant.titre}</Link> ({anneeTexte(avant)}).
                </p>
              )}
              {suites.length > 0 && (
                <>
                  {oeuvre.meneA?.note && <p className="vitrine-texte">{oeuvre.meneA.note}</p>}
                  <ul className="vitrine-liste">
                    {suites.map((o) => (
                      <li key={o.id}>
                        <Link to={`/oeuvres/${o.id}`}>{o.titre}</Link> ({anneeTexte(o)})
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}

          {onglet === 'sources' && (
            <div
              id={`${idBase}-panel-sources`}
              role="tabpanel"
              aria-labelledby={`${idBase}-tab-sources`}
              className="vitrine-panneau"
            >
              <p className="vitrine-texte">Références et sources documentaires associées à cette œuvre :</p>
              <ul className="vitrine-liste">
                {oeuvre.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer">
                      {s.titre}<span className="visuellement-cache"> (nouvel onglet)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="vitrine-actions">
            <Link to={`/visite/${oeuvre.salle}/${oeuvre.id}`} className="vitrine-cta">
              <span className="vitrine-cta-texte">Voir dans la salle</span>
              <span className="vitrine-cta-fleche" aria-hidden="true"><Icone nom="droite" taille={15} /></span>
            </Link>
            <LectureAudio
              segments={segmentsOeuvre(oeuvre, { narrateur, facileALire })}
              libelle={narrateur ? 'Écouter le Voyageur' : 'Écouter cette fiche'}
            />
          </div>

          {liste.length > 1 && (
            <nav className="vitrine-carrousel" aria-label="Œuvres de la même salle">
              <div className="vitrine-carrousel-ligne">
                {precedente ? (
                  <Link
                    to={`/oeuvres/${precedente.id}`}
                    className="vitrine-fleche"
                    aria-label={`Œuvre précédente : ${precedente.titre}`}
                    title={precedente.titre}
                  >
                    <Icone nom="gauche" taille={18} />
                  </Link>
                ) : (
                  <span className="vitrine-fleche" aria-disabled="true">
                    <Icone nom="gauche" taille={18} />
                  </span>
                )}

                <ul className="vitrine-vignettes">
                  {vignettes.map((o) => {
                    const courante = o.id === oeuvre.id;
                    return (
                      <li key={o.id}>
                        <Link
                          to={`/oeuvres/${o.id}`}
                          className={`vitrine-vignette${courante ? ' est-courante' : ''}`}
                          aria-current={courante ? 'page' : undefined}
                        >
                          <Planche oeuvre={o} couleur={salle?.couleur} decorative />
                          <span className="vitrine-vignette-titre">{o.titre}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>

                {suivante ? (
                  <Link
                    to={`/oeuvres/${suivante.id}`}
                    className="vitrine-fleche"
                    aria-label={`Œuvre suivante : ${suivante.titre}`}
                    title={suivante.titre}
                  >
                    <Icone nom="droite" taille={18} />
                  </Link>
                ) : (
                  <span className="vitrine-fleche" aria-disabled="true">
                    <Icone nom="droite" taille={18} />
                  </span>
                )}
              </div>

              <div className="vitrine-progression" aria-hidden="true">
                <span className="vitrine-progression-piste">
                  <span className="vitrine-progression-barre" style={{ width: `${progression}%` }} />
                </span>
                <span className="vitrine-progression-chiffre">{index + 1} / {liste.length}</span>
              </div>
            </nav>
          )}
        </div>
      </article>
      </div>
    </div>
  );
}

export default function Oeuvre() {
  const { id } = useParams();
  const etat = useMusee((s) => s.etat);
  const oeuvre = useOeuvre(id);
  useTitre(oeuvre ? oeuvre.titre : 'Œuvre');

  if (etat !== 'pret') return <p className="etat-chargement" role="status">Restauration du souvenir…</p>;
  if (!oeuvre) {
    return (
      <div className="conteneur page etroit">
        <h1>Œuvre introuvable</h1>
        <p>Ce souvenir est introuvable. <Link to="/frise">Retour à la collection</Link></p>
      </div>
    );
  }
  return <Page key={oeuvre.id} oeuvre={oeuvre} />;
}
