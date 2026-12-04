import { useEffect, useRef, useState } from 'react';
import { anneesTexte, dansEpoque, regler, station, useEpoque, useEpoqueCourante } from '../stores/epoque.js';
import { effacementActif, mouvementReduitEffectif, useReglages } from '../stores/reglages.js';
import { Link, useLocation } from 'react-router-dom';
import { anneeTexte, trouverSalle, useMusee } from '../stores/musee.js';
import { useEstVisitee } from '../stores/memoire.js';
import { useInterets, useNomsInterets } from '../stores/interets.js';
import { useTitre } from '../hooks/useTitre.js';
import { texteAffiche } from '../utils/lecture.js';
import { usePhoto } from '../utils/photo.js';
import Planche from '../components/Planche.jsx';
import Icone from '../components/Icone.jsx';

const DEBUT = 2006;
const FIN = 2046;
const REPERES = [2006, 2011, 2016, 2021, 2026, 2031, 2036, 2041, 2046];
const part = (annee) => Math.min(100, Math.max(0, ((annee - DEBUT) / (FIN - DEBUT)) * 100));
const position = (annee) => `${part(annee)}%`;

// Sélecteur d'époques au-dessus de l'axe chronologique.
function ChoixEpoque({ epoques }) {
  const id = useEpoque((s) => s.id);
  const bouton = (e, style) => (
    <button key={e.id} type="button" style={style} aria-pressed={e.id === id} onClick={() => regler(e, station(epoques, e))}>
      <strong>{e.nom}</strong>
      <span>{anneesTexte(e)}</span>
    </button>
  );
  const datees = epoques.filter((e) => e.debut != null && !e.comprimee);
  const hors = epoques.find((e) => e.debut == null);
  return (
    <div className="axe-selecteur" role="group" aria-label="Choisir une époque">
      <div className="axe-selecteur-temps">
        {datees.map((e) => {
          const gauche = part(e.debut - 0.5);
          return bouton(e, { left: `${gauche}%`, width: `${part(e.fin + 0.5) - gauche}%` });
        })}
      </div>
      {hors && <div className="axe-selecteur-jamais">{bouton(hors)}</div>}
    </div>
  );
}

// Nuage de points interactif 2006 → 2046.
function Axe({ oeuvres, salles, epoques, choisies, epoque }) {
  const [survol, setSurvol] = useState(null);
  const defilement = useRef(null);
  const mouvementReduit = useReglages(mouvementReduitEffectif);

  useEffect(() => {
    const cadre = defilement.current;
    if (!epoque || !cadre) return;
    const temps = cadre.querySelector('.axe-temps');
    const gauche = epoque.debut == null
      ? cadre.scrollWidth
      : temps.offsetLeft + temps.offsetWidth * (part(epoque.debut) / 100) - 24;
    cadre.scrollTo({ left: Math.max(0, gauche), behavior: mouvementReduit ? 'auto' : 'smooth' });
  }, [epoque, mouvementReduit]);

  const piles = new Map();
  const points = oeuvres.map((o) => {
    const colonne = o.annee ?? 'jamais';
    const rang = piles.get(colonne) ?? 0;
    piles.set(colonne, rang + 1);
    return { o, rang, salle: trouverSalle(salles, o.salle) };
  });
  const abscisse = (o) => (!o.annee ? '50%' : position(o.annee));

  const point = ({ o, rang, salle }) => {
    const pourVous = choisies.includes(o.salle);
    const montrer = () => setSurvol(`${anneeTexte(o)} · ${o.titre} · ${salle?.nom}`);
    return (
      <li key={o.id} style={{ left: abscisse(o), '--rang': rang, '--salle': salle?.couleur }}>
        <Link
          to={`/oeuvres/${o.id}`}
          className={`point${pourVous ? ' point-pour-vous' : ''}${epoque && !dansEpoque(o, epoque) ? ' point-hors-epoque' : ''}`}
          aria-label={`${o.titre}, ${anneeTexte(o)}, salle ${salle?.nom}${pourVous ? ', dans vos centres d\'intérêt' : ''}`}
          onMouseEnter={montrer}
          onFocus={montrer}
          onMouseLeave={() => setSurvol(null)}
          onBlur={() => setSurvol(null)}
        />
      </li>
    );
  };

  return (
    <figure className="axe">
      <div ref={defilement} className="axe-defilement" tabIndex={0} role="region" aria-label="Axe chronologique des œuvres, de 2006 à 2046">
        <ChoixEpoque epoques={epoques} />
        <div className="axe-toile">
          <div className="axe-temps">
            {epoque && epoque.debut != null && epoque.debut >= DEBUT && (
              <span
                className="axe-epoque"
                style={{ left: position(epoque.debut - 0.5), width: `${part(epoque.fin + 0.5) - part(epoque.debut - 0.5)}%` }}
                aria-hidden="true"
              />
            )}
            <span className="axe-aujourdhui" style={{ left: position(2026) }} aria-hidden="true">
              <span>2026 · seuil du futur</span>
            </span>
            <ul className="liste-nue">{points.filter((p) => p.o.annee >= DEBUT).map(point)}</ul>
            <div className="axe-reperes" aria-hidden="true">
              {REPERES.map((a) => <span key={a} style={{ left: position(a) }}>{a}</span>)}
            </div>
          </div>
          <div className={`axe-jamais${epoque && epoque.debut == null ? ' axe-jamais-reglee' : ''}`}>
            <ul className="liste-nue">{points.filter((p) => !p.o.annee).map(point)}</ul>
            <div className="axe-reperes" aria-hidden="true"><span style={{ left: '50%' }}>Jamais</span></div>
          </div>
        </div>
      </div>
      <figcaption className="axe-lecture" aria-hidden="true">{survol ?? 'Chaque point est une œuvre. Cliquez sur une époque ou faites défiler le temps.'}</figcaption>
    </figure>
  );
}

// Carte cinématique 3D façon « 1950 / Joseph Wilson » :
// fond sépia atmosphérique, photo + couches fantômes et titre doré à gauche,
// grand millésime lumineux + barre biseautée + texte éditorial à droite.
function CarteChronique({ oeuvre, salles, rang, total, actif, onActiver }) {
  const facileALire = useReglages((s) => s.r.facileALire);
  const effacement = useReglages(effacementActif);
  const mouvementReduit = useReglages(mouvementReduitEffectif);
  const visitee = useEstVisitee(oeuvre.id);
  const pourVous = useInterets((s) => s.salles.includes(oeuvre.salle));
  const salle = trouverSalle(salles, oeuvre.salle);
  const photo = usePhoto(oeuvre);
  const effacee = !visitee && effacement;
  const carteRef = useRef(null);

  function surMouvement(e) {
    if (mouvementReduit) return;
    const el = carteRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', `${((0.5 - py) * 7).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${((px - 0.5) * 9).toFixed(2)}deg`);
    el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
  }

  function surSortie() {
    const el = carteRef.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  }

  return (
    <article
      ref={carteRef}
      className={`chronique-carte${actif ? ' est-active' : ''}`}
      style={{ '--i': rang, '--total': total }}
      onMouseEnter={onActiver}
      onMouseMove={surMouvement}
      onMouseLeave={surSortie}
      onFocus={onActiver}
    >
      {photo?.src && (
        <div
          className="chronique-fond"
          style={{ '--image': `url("${photo.src}")` }}
          aria-hidden="true"
        />
      )}
      <span className="chronique-lueur" aria-hidden="true" />

      <div className="chronique-gauche">
        <div className="chronique-cadre">
          <div className="chronique-ombre-1" aria-hidden="true" />
          <div className="chronique-ombre-2" aria-hidden="true" />
          <div className="chronique-media">
            <Planche oeuvre={oeuvre} couleur={salle?.couleur} effacee={effacee} decorative />
            <span className="chronique-reflet" aria-hidden="true" />
          </div>
        </div>
        <h4 className="chronique-titre">
          <Link to={`/oeuvres/${oeuvre.id}`} className="chronique-lien">
            {oeuvre.titre}
            {effacee && <span className="visuellement-cache"> (souvenir à restaurer)</span>}
            {visitee && <span className="visuellement-cache"> (déjà visitée)</span>}
          </Link>
        </h4>
        <span className="chronique-salle">
          {salle?.nom}
          {pourVous ? ' · Pour vous' : ''}
        </span>
      </div>

      <div className="chronique-droite">
        <div className="chronique-barre" aria-hidden="true" />
        <div className="chronique-recit">
          <p className="chronique-extrait">{texteAffiche(oeuvre, facileALire)}</p>
          <Link to={`/oeuvres/${oeuvre.id}`} className="chronique-cta">
            Voir l'œuvre <Icone nom="fleche" taille={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}

// Un chapitre par année : révélation au défilement + mise en scène 3D des œuvres de l'année.
function ChapitreAnnee({ cle, liste, titre, ancre, salles }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [actif, setActif] = useState(0);
  const jamais = cle === 'jamais';
  const idTitre = `titre-annee-${cle}${ancre ? '' : '-bis'}`;

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      id={ancre ? `annee-${cle}` : undefined}
      data-annee={ancre ? cle : undefined}
      className={`chronique-annee${visible ? ' est-visible' : ''}${liste.length === 1 ? ' chronique-unique' : ''}`}
      tabIndex={-1}
      aria-labelledby={idTitre}
    >
      <header className="chronique-repere">
        <h3 id={idTitre} className="chronique-millesime">
          <span className="chronique-numero">{jamais ? 'Jamais' : cle}</span>
          <span className="chronique-filet" aria-hidden="true" />
        </h3>
        <div className="chronique-meta">
          {titre && <p className="chronique-sous-titre">{titre}</p>}
          <span className="chronique-compte">
            {liste.length} {liste.length > 1 ? 'œuvres' : 'œuvre'}
          </span>
        </div>
      </header>

      <ol className={`chronique-grille chronique-n-${Math.min(liste.length, 4)}`}>
        {liste.map((o, i) => (
          <li key={o.id}>
            <CarteChronique
              oeuvre={o}
              salles={salles}
              rang={i}
              total={liste.length}
              actif={actif === i}
              onActiver={() => setActif(i)}
            />
          </li>
        ))}
      </ol>
    </section>
  );
}

const PERIODES = [
  { type: 'reel', repere: '2006 → 2026', badge: 'Époque Classique', titre: 'Le réel', filtre: (o) => o.type === 'reel' && o.annee >= DEBUT && o.annee <= 2026 },
  { type: 'futur', repere: '2027 → 2046', badge: 'Horizon Futur', titre: 'Le futur plausible', filtre: (o) => o.type === 'futur' && o.annee >= 2027 },
  { type: 'jamais', repere: 'Hors du temps', badge: 'Imaginaire', titre: 'Ce qui n\'arrivera sans doute jamais', filtre: (o) => o.type === 'jamais' },
];

const cleDe = (o) => o.annee ?? 'jamais';

function ParAnnee({ oeuvres, titres, ancres, salles }) {
  const groupes = new Map();
  for (const o of oeuvres) groupes.set(cleDe(o), [...(groupes.get(cleDe(o)) ?? []), o]);
  return [...groupes].map(([cle, liste]) => {
    const jamais = cle === 'jamais';
    const titre = jamais ? 'Hors du temps' : titres.find((a) => a.annee === cle)?.titre;
    const ancre = !ancres || ancres.has(cle);
    return (
      <ChapitreAnnee
        key={cle}
        cle={cle}
        liste={liste}
        titre={titre}
        ancre={ancre}
        salles={salles}
      />
    );
  });
}

function Chiffres({ chiffres = [] }) {
  return (
    <ul className="chiffres">
      {chiffres.map((c) => (
        <li key={c.legende}>
          <strong>{c.valeur}</strong>
          <span>{c.legende}</span>
          {c.mention && <em>{c.mention}</em>}
          {c.source && (
            <a href={c.source.url} target="_blank" rel="noopener noreferrer">
              Source<span className="visuellement-cache"> : {c.source.titre} (nouvel onglet)</span>
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function Frise() {
  useTitre('La frise du temps');
  const { hash, key } = useLocation();
  const epoques = useMusee((s) => s.epoques);
  const annees = useMusee((s) => s.annees);
  const etat = useMusee((s) => s.etat);
  const oeuvres = useMusee((s) => s.oeuvres);
  const salles = useMusee((s) => s.salles);
  const choisies = useInterets((s) => s.salles);
  const noms = useNomsInterets();
  const courante = useEpoqueCourante();
  const reglee = useEpoque((s) => s.choisie);
  const epoque = reglee ? courante : undefined;

  // « /frise#annee-2021 » (ou -jamais) mène à cet endroit de la liste.
  useEffect(() => {
    const cle = /^#annee-(\d{4}|jamais)$/.exec(hash)?.[1];
    if (etat !== 'pret' || !cle) return undefined;
    const attente = setTimeout(() => {
      const cible = document.querySelector(`[data-annee="${cle}"]`);
      cible?.scrollIntoView();
      cible?.focus({ preventScroll: true });
    }, 50);
    return () => clearTimeout(attente);
  }, [etat, hash, key]);

  const prises = new Set();
  const periodes = PERIODES.map((p) => {
    const liste = oeuvres.filter(p.filtre);
    const ancres = new Set(liste.map(cleDe).filter((c) => !prises.has(c)));
    ancres.forEach((c) => prises.add(c));
    return { ...p, liste, ancres };
  });

  const imageBandeau = epoque?.image?.fichier
    ? `/images/epoques/${epoque.image.fichier}`
    : '/images/epoques/origines.jpg';

  return (
    <div className="conteneur page collection-ecran">
      <div className="collection-bandeau">
        <div
          className="collection-bandeau-image"
          style={{ '--image': `url("${imageBandeau}")` }}
          aria-hidden="true"
        />
        <div className="collection-bandeau-voile" aria-hidden="true" />
        <div className="conteneur collection-bandeau-contenu">
          <span className="vitrine-monde-pill">2006–2046 · Musée du Temps</span>
          <h1>La frise du temps</h1>
          <p className="chapeau">Quarante ans de réussites humaines, du réel jusqu'en 2026 au futur plausible jusqu'en 2046.</p>
        </div>
      </div>

      {choisies.length > 0 && (
        <p>
          Pour vous : {noms.join(', ')}.{' '}
          <Link to="/salles#interets">Modifier</Link>
        </p>
      )}

      {etat !== 'pret' ? (
        <p className="etat-chargement" role="status">Chargement de la frise…</p>
      ) : (
        <>
          <Axe oeuvres={oeuvres} salles={salles} epoques={epoques} choisies={choisies} epoque={epoque} />
          {epoque && (
            <p className="frise-epoque">
              <strong>{epoque.nom}, {anneesTexte(epoque)}.</strong> {epoque.accroche}
            </p>
          )}
          {epoque && !epoque.comprimee && <Chiffres chiffres={epoque.chiffres} />}

          <div className="chronique-corps">
            {periodes.map((p) => (
              <section
                key={p.type}
                className="frise-periode"
                aria-labelledby={`titre-${p.type}`}
              >
                <div className="section-titre chronique-periode-entete">
                  <div>
                    <span className="chronique-periode-badge">{p.badge}</span>
                    <h2 id={`titre-${p.type}`}>{p.titre}</h2>
                  </div>
                  <p className="chronique-periode-repere">{p.repere}</p>
                </div>
                <ParAnnee oeuvres={p.liste} titres={annees} ancres={p.ancres} salles={salles} />
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
