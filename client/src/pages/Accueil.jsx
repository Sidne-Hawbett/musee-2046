import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { anneeTexte, useMusee } from '../stores/musee.js';
import { useMemoire, useProgression } from '../stores/memoire.js';
import { anneesTexte, regler, station, useEpoqueCourante } from '../stores/epoque.js';
import { useTitre } from '../hooks/useTitre.js';
import { useDecor } from '../utils/photo.js';
import FondEpoque from '../components/FondEpoque.jsx';
import CreditFond from '../components/CreditFond.jsx';
import Planche from '../components/Planche.jsx';
import TuilesSalles from '../components/TuilesSalles.jsx';
import RecitVoyageur from '../components/RecitVoyageur.jsx';
import JaugeMemoire from '../components/JaugeMemoire.jsx';
import Icone from '../components/Icone.jsx';
import '../styles/accueil-galerie.css';

// L'ancre de chaque époque dans la collection.
const ancreDe = (e) => (e.debut == null ? 'jamais' : e.comprimee ? 'origines' : e.debut);

/*
 * La ligne du temps en trois parties, calée sur les six époques : les origines en pointillé
 * (1796–2005, comprimées), un point par œuvre de 2006 à 2046, puis « hors du temps » qui
 * s'efface. Décorative : les liens des époques disent la même chose.
 */
function LigneDuTemps({ epoques, oeuvres }) {
  const datees = epoques.filter((e) => e.debut != null && !e.comprimee);
  const place = (e, annee) => `${((annee - e.debut + 0.5) / (e.fin - e.debut + 1)) * 100}%`;
  return (
    <div className="ligne-temps" aria-hidden="true">
      <span className="ligne-origines" />
      <div className="ligne-annees">
        {datees.map((e) => (
          <span key={e.id}>
            {oeuvres.filter((o) => o.annee >= e.debut && o.annee <= e.fin).map((o) => (
              <span key={o.id} className="ligne-point" style={{ left: place(e, o.annee) }} />
            ))}
            {2026 >= e.debut && 2026 <= e.fin && (
              <span className="ligne-aujourdhui" style={{ left: place(e, 2026) }}><span>aujourd'hui</span></span>
            )}
          </span>
        ))}
      </div>
      <span className="ligne-hors" />
    </div>
  );
}

function Temps() {
  const epoques = useMusee((s) => s.epoques);
  const oeuvres = useMusee((s) => s.oeuvres);
  return (
    <section className="section" aria-labelledby="titre-temps">
      <h2 id="titre-temps" className="annees-affiche">Des origines à 2046</h2>
      <p className="annees-sous-titre">1796 · 2006&nbsp;→&nbsp;2046 · hors&nbsp;du&nbsp;temps</p>
      <LigneDuTemps epoques={epoques} oeuvres={oeuvres} />
      <ul className="epoques-liste" aria-label="Les époques dans la collection">
        {epoques.map((e) => (
          <li key={e.id}>
            <Link to={`/frise#annee-${ancreDe(e)}`}>
              <strong>{e.nom}</strong>
              <span>{anneesTexte(e)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/frise" className="lien-fleche">Voir la frise <Icone nom="fleche" taille={18} /></Link>
    </section>
  );
}

export default function Accueil() {
  useTitre('Accueil');
  const etat = useMusee((s) => s.etat);
  const epoques = useMusee((s) => s.epoques);
  const salles = useMusee((s) => s.salles);
  const oeuvres = useMusee((s) => s.oeuvres);
  const visitees = useMemoire((s) => s.visitees);
  const epoque = useEpoqueCourante();
  const { nombre } = useProgression();
  const pret = etat === 'pret';

  const indexEpoque = useMemo(() => {
    if (!epoques.length || !epoque) return 0;
    const idx = epoques.findIndex((e) => e.id === epoque.id);
    return idx >= 0 ? idx : 0;
  }, [epoques, epoque]);

  function changerEpoque(delta) {
    if (!epoques.length) return;
    const suivante = epoques[(indexEpoque + delta + epoques.length) % epoques.length];
    regler(suivante, station(epoques, suivante), true);
  }

  const salleVisite = salles[0] ?? null;
  const salleGuidee = salles[2] ?? salles[1] ?? salles[0] ?? null;
  const decorVisite = useDecor(salleVisite);
  const decorGuidee = useDecor(salleGuidee);

  const oeuvresVitrine = useMemo(() => {
    const avecImage = oeuvres.filter((o) => o.image?.fichier);
    const base = avecImage.length >= 5 ? avecImage : oeuvres;
    return base.slice(0, 5);
  }, [oeuvres]);

  const oeuvreDuJour = oeuvresVitrine[0] ?? null;
  const oeuvresFlottantes = oeuvresVitrine.slice(1, 5);

  return (
    <div className="accueil-ecrin">
      <section className="ac-hero" aria-labelledby="titre-accueil">
        <div className="ac-hero-fond">
          <FondEpoque />
          <CreditFond epoque={epoque} />
        </div>
        <div className="ac-hero-voile" aria-hidden="true" />

        <div className="ac-hero-conteneur">
          <div className="ac-hero-principal">
            <div className="ac-hero-texte">
              <p className="ac-hero-eyebrow">
                <span>{epoque ? epoque.nom : 'Musée 2046'}</span>
                <span className="ac-hero-eyebrow-tiret" aria-hidden="true" />
                <span>{epoque ? anneesTexte(epoque) : '2006–2046'}</span>
              </p>
              <h1 id="titre-accueil" className="ac-hero-titre">
                Quarante ans de réussites humaines
              </h1>
              <p className="ac-hero-chapeau">
                Visitez-les avant que nos souvenirs du futur ne s'effacent.
              </p>
              <div className="ac-hero-actions">
                <Link to="/visite" className="ac-lien-souligne">
                  Entrer dans le musée <Icone nom="fleche" taille={18} />
                </Link>
                <Link to="/visite-guidee" className="ac-lien-discret">
                  Visite guidée
                </Link>
              </div>
            </div>

            {epoques.length > 1 && (
              <div className="ac-hero-compteur" role="group" aria-label="Changer d'époque">
                <button
                  type="button"
                  className="ac-compteur-btn"
                  onClick={() => changerEpoque(-1)}
                  aria-label="Époque précédente"
                >
                  <Icone nom="gauche" taille={16} />
                </button>
                <span className="ac-compteur-chiffre">
                  {indexEpoque + 1}/{epoques.length}
                </span>
                <button
                  type="button"
                  className="ac-compteur-btn"
                  onClick={() => changerEpoque(1)}
                  aria-label="Époque suivante"
                >
                  <Icone nom="droite" taille={16} />
                </button>
              </div>
            )}
          </div>

          <ul className="ac-trois-cartes" aria-label="Accès directs">
            <li className="ac-mini-carte">
              <div className="ac-mini-visuel">
                {decorVisite && (
                  <span
                    className="ac-mini-visuel-img"
                    style={{ backgroundImage: `url("${decorVisite}")` }}
                    aria-hidden="true"
                  />
                )}
              </div>
              <p className="ac-mini-categorie">Visite immersive</p>
              <h2 className="ac-mini-titre">
                <Link to="/visite">Parcourir les salles</Link>
              </h2>
              <p className="ac-mini-sous">Restaurez les œuvres une à une en explorant le musée.</p>
            </li>

            <li className="ac-mini-carte">
              <div className="ac-mini-visuel">
                {decorGuidee && (
                  <span
                    className="ac-mini-visuel-img"
                    style={{ backgroundImage: `url("${decorGuidee}")` }}
                    aria-hidden="true"
                  />
                )}
              </div>
              <p className="ac-mini-categorie">Visite guidée</p>
              <h2 className="ac-mini-titre">
                <Link to="/visite-guidee">Le parcours du Voyageur</Link>
              </h2>
              <p className="ac-mini-sous">Une traversée choisie de 2006 à 2046.</p>
            </li>

            <li className="ac-mini-carte">
              <div className="ac-mini-visuel">
                {oeuvreDuJour && (
                  <Planche
                    oeuvre={oeuvreDuJour}
                    effacee={!visitees.has(oeuvreDuJour.id)}
                    decorative
                  />
                )}
              </div>
              <p className="ac-mini-categorie">Œuvre du jour</p>
              <h2 className="ac-mini-titre">
                {oeuvreDuJour ? (
                  <Link to={`/oeuvres/${oeuvreDuJour.id}`}>{oeuvreDuJour.titre}</Link>
                ) : (
                  <Link to="/salles">Découvrir la collection</Link>
                )}
              </h2>
              <p className="ac-mini-sous">
                {oeuvreDuJour ? `${anneeTexte(oeuvreDuJour)} · Collection 2046` : 'Chargement…'}
              </p>
            </li>
          </ul>
        </div>
      </section>

      {!pret && <p className="etat-chargement" role="status">Ouverture du musée…</p>}

      {oeuvresFlottantes.length > 0 && (
        <section className="ac-museu" aria-labelledby="titre-galerie-flottante">
          <div className="ac-museu-conteneur">
            <div className="ac-museu-tete">
              <h2 id="titre-galerie-flottante" className="ac-museu-titre">
                Mémoires d'avenir
              </h2>
              <p className="ac-museu-sous">
                Des avancées réelles et plausibles suspendues entre 2006 et 2046.
              </p>
            </div>

            <ul className="ac-museu-grille">
              {oeuvresFlottantes.map((o) => (
                <li key={o.id} className="ac-museu-carte">
                  <div className="ac-museu-cadre">
                    <Planche oeuvre={o} effacee={!visitees.has(o.id)} decorative />
                  </div>
                  <p className="ac-museu-legende">
                    <Link to={`/oeuvres/${o.id}`}>{o.titre}</Link>
                    <span className="ac-museu-annee">{anneeTexte(o)}</span>
                  </p>
                </li>
              ))}
            </ul>

            <div className="ac-museu-barre">
              <span className="ac-museu-barre-label">Expositions</span>
              <ul className="ac-museu-jalons" aria-label="Époques clés">
                {epoques.slice(0, 4).map((e) => (
                  <li key={e.id}>
                    <Link to={`/frise#annee-${ancreDe(e)}`}>
                      <strong>{e.nom}</strong>
                      <span>{anneesTexte(e)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link to="/frise" className="ac-btn-pilule">
                Explorer la frise
              </Link>
            </div>
          </div>
        </section>
      )}

      <div className="conteneur page accueil-suite">
        <section aria-labelledby="titre-salles">
          <div className="section-titre">
            <h2 id="titre-salles">Les salles</h2>
            {nombre > 0 ? <JaugeMemoire compacte /> : <p>Les images en sépia attendent votre visite.</p>}
          </div>
          <TuilesSalles />
        </section>
      </div>

      <RecitVoyageur />

      <div className="conteneur page">
        <Temps />
      </div>
    </div>
  );
}
