import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { oeuvresDeSalle, trouverSalle, useMusee } from '../stores/musee.js';
import { useMemoire, useProgression } from '../stores/memoire.js';
import { effacementActif, parallaxeActive, useReglages } from '../stores/reglages.js';
import { prioritaires, useInterets, useNomsInterets } from '../stores/interets.js';
import { useTitre } from '../hooks/useTitre.js';
import { BaieOeuvre, Decor } from '../components/visite/Baie.jsx';
import Planche from '../components/Planche.jsx';
import LectureAudio from '../components/LectureAudio.jsx';
import JaugeMemoire from '../components/JaugeMemoire.jsx';
import Icone from '../components/Icone.jsx';

// Libellés courts des centres d'intérêt
const COURTS = {
  climat: 'Climat', sante: 'Santé', espace: 'Espace', numerique: 'Numérique',
  societe: 'Société', insolite: 'Insolite', 'science-fiction': 'Science-fiction',
};

// Une travée de galerie en réduction : la même que dans la visite immersive.
function Miniature() {
  const oeuvres = useMusee((s) => s.oeuvres);
  const salles = useMusee((s) => s.salles);
  const choisies = useInterets((s) => s.salles);
  const visitees = useMemoire((s) => s.visitees);
  const effacement = useReglages(effacementActif);
  const parallaxe = useReglages(parallaxeActive);
  const cadre = useRef(null);

  const premiere = choisies.length ? oeuvresDeSalle(oeuvres, prioritaires(salles, choisies)[0]?.id)[0] : null;
  const oeuvre = premiere ?? oeuvres.find((o) => o.id === 'ingenuity-mars') ?? oeuvres[0];
  if (!oeuvre) return <div className="miniature" />;
  const salle = trouverSalle(salles, oeuvre.salle);

  // Légère profondeur au survol, coupée avec le réglage ou les animations réduites.
  function suivre(e) {
    if (!parallaxe || e.pointerType !== 'mouse') return;
    const r = cadre.current.getBoundingClientRect();
    cadre.current.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
  }

  return (
    <Link
      ref={cadre}
      to={`/visite/${salle.id}/${oeuvre.id}`}
      className="miniature galerie"
      style={{ '--salle': salle.couleur, '--parallaxe': parallaxe ? 1 : 0 }}
      aria-label={`Voir « ${oeuvre.titre} » dans la salle ${salle.nom}`}
      onPointerMove={suivre}
      onPointerLeave={() => cadre.current.style.setProperty('--px', 0)}
    >
      <Decor />
      <BaieOeuvre oeuvre={oeuvre} couleur={salle.couleur} active statique effacee={effacement && !visitees.has(oeuvre.id)} />
      <span className="miniature-legende" aria-hidden="true">
        Salle {salle.nom} <Icone nom="fleche" taille={16} />
      </span>
    </Link>
  );
}

function Interets() {
  const salles = useMusee((s) => s.salles);
  const { salles: choisies, passe, basculer, passer, effacer } = useInterets();
  const noms = useNomsInterets();
  const nombre = choisies.length;

  return (
    <section id="interets" className="section" aria-labelledby="titre-interets">
      <div className="section-titre">
        <h2 id="titre-interets">Qu'est-ce qui vous passionne ?</h2>
        <p>
          Facultatif. Les salles choisies passent en tête du plan, la frise les met en avant et
          la visite guidée est composée de leurs œuvres. Vos choix restent sur cet appareil.
        </p>
      </div>
      <fieldset className="choix-interets">
        <legend className="visuellement-cache">Choisissez vos centres d'intérêt</legend>
        {salles.map((s) => (
          <label key={s.id} className="choix" style={{ '--salle': s.couleur }}>
            <input type="checkbox" checked={choisies.includes(s.id)} onChange={() => basculer(s.id)} />
            <span>{COURTS[s.id] || s.nom}</span>
          </label>
        ))}
      </fieldset>
      <div className="actions">
        <button type="button" className="bouton bouton-petit" onClick={passer}>Passer</button>
        {nombre > 0 && (
          <button type="button" className="bouton bouton-petit" onClick={effacer}>Tout décocher</button>
        )}
      </div>
      <p className="statut-interets" role="status" aria-live="polite">
        {nombre > 0
          ? `${nombre} centre${nombre > 1 ? 's' : ''} d'intérêt choisi${nombre > 1 ? 's' : ''} : ${noms.join(', ')}.`
          : passe ? 'Pas de préférence : tout le musée est présenté.' : ''}
      </p>
    </section>
  );
}

export default function Accueil() {
  useTitre('Accueil');
  const etat = useMusee((s) => s.etat);
  const oeuvres = useMusee((s) => s.oeuvres);
  const salles = useMusee((s) => s.salles);
  const recit = useMusee((s) => s.recit);
  const choisies = useInterets((s) => s.salles);
  const { nombre, total, complete } = useProgression();
  // Le mot de la fin du Voyageur remplace l'intro quand tous les souvenirs sont restaurés.
  const segmentsRecit = complete && recit.fin ? [recit.fin] : recit.intro;
  const pret = etat === 'pret';

  return (
    <>
      <section className="heros" aria-labelledby="titre-accueil">
        <div className="conteneur heros-grille">
          <div className="heros-texte">
            <p className="surtitre">Nuit de l'Info 2026 · Exposition permanente</p>
            <h1 id="titre-accueil">Musée 2046 : les réussites de l'Humanité</h1>
            <p className="chapeau">
              Une IA nous a projetés en 2046. De retour en 2026, nous avons quelques heures pour
              exposer ce que nous avons vu, <strong>avant que nos souvenirs du futur ne s'effacent</strong>.
            </p>
            <p className="heros-promesse">
              40 ans d'inventions, de 2006 à 2046 : le réel jusqu'en 2026, puis un futur
              <em> plausible</em>, où chaque invention part d'une technologie qui existe déjà.
            </p>
            <div className="actions">
              <Link to="/visite" className="bouton bouton-principal">Entrer dans le musée</Link>
              <Link to="/visite-guidee" className="bouton bouton-clair">Visite guidée du Voyageur</Link>
            </div>
          </div>
          <Miniature />
        </div>
      </section>

      <div className="bandeau">
        <dl className="conteneur bandeau-liste">
          <div><dt>œuvres</dt><dd>{pret ? oeuvres.length : '…'}</dd></div>
          <div><dt>salles</dt><dd>{pret ? salles.length : '…'}</dd></div>
          <div><dt>quarante ans</dt><dd>2006–2046</dd></div>
          <div><dt>souvenirs restaurés</dt><dd>{nombre}/{pret ? total : '…'}</dd></div>
        </dl>
      </div>

      <div className="conteneur page">
        {!pret && <p className="etat-chargement" role="status">Ouverture du musée…</p>}

        {segmentsRecit.length > 0 && (
          <section className="recit" aria-labelledby="titre-recit">
            <p className="surtitre">Le Voyageur raconte</p>
            <h2 id="titre-recit">{complete ? 'Merci, vous m\'avez tout rendu' : 'Le récit du retour de 2046'}</h2>
            <blockquote className="citation">
              {segmentsRecit.map((p) => <p key={p}>{p}</p>)}
            </blockquote>
            <LectureAudio segments={segmentsRecit} libelle="Écouter le Voyageur" />
          </section>
        )}

        <section className="section memoire" aria-labelledby="titre-memoire">
          <h2 id="titre-memoire">Vos souvenirs s'effacent</h2>
          <div>
            <p>
              Les œuvres que vous n'avez pas visitées apparaissent en sépia, comme de vieilles
              pellicules. Ouvrez-les pour les restaurer et faire monter la jauge jusqu'à 100 %.
            </p>
            <JaugeMemoire />
            {nombre === 0 && <p className="discret">Aucun souvenir restauré pour l'instant.</p>}
          </div>
        </section>

        <section className="section" aria-labelledby="titre-salles">
          <div className="section-titre">
            <h2 id="titre-salles">Les salles</h2>
            <p><Link to="/salles">Voir le plan du musée</Link></p>
          </div>
          <ul className="grille-cartes">
            {prioritaires(salles, choisies).map((s) => (
              <li key={s.id}>
                <article className="carte carte-salle" style={{ '--salle': s.couleur }}>
                  <Planche oeuvre={{ id: `salle-${s.id}` }} couleur={s.couleur} sansAnnee decorative />
                  <div className="cartel">
                    <p className="surtitre surtitre-salle">
                      Salle {String(salles.indexOf(s) + 1).padStart(2, '0')}
                      {choisies.includes(s.id) && ' · ★ Pour vous'}
                    </p>
                    <h3 className="cartel-titre"><Link to={`/salles/${s.id}`} className="carte-lien">{s.nom}</Link></h3>
                    <p className="discret">{s.sousTitre}</p>
                    <p className="cartel-etat">{s.nombreOeuvres} œuvres</p>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </section>

        <Interets />

        <section className="section" aria-labelledby="titre-explorer">
          <div className="section-titre">
            <h2 id="titre-explorer">Par où commencer ?</h2>
          </div>
          <ul className="liste-nue pistes">
            <li>
              <h3><Link to="/frise">La frise 2006–2046</Link></h3>
              <p>Le couloir central du musée : le réel d'abord, puis le futur plausible.</p>
              <span className="apercu-frise" aria-hidden="true">
                {oeuvres.filter((o) => o.annee).map((o) => (
                  <span key={o.id} style={{ left: `${((o.annee - 2006) / 40) * 100}%`, background: trouverSalle(salles, o.salle)?.couleur }} />
                ))}
              </span>
            </li>
            <li>
              <h3><Link to="/salles">Le plan du musée</Link></h3>
              <p>7 salles : climat, santé, espace, numérique, société, insolite et science-fiction.</p>
            </li>
            <li>
              <h3><Link to="/recherche">Rechercher</Link></h3>
              <p>Trouvez une œuvre par mot-clé, par salle ou par période.</p>
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
