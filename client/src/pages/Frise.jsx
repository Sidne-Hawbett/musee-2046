import { useEffect, useRef, useState } from 'react';
import { anneesTexte, dansEpoque, useEpoque, useEpoqueCourante } from '../stores/epoque.js';
import { mouvementReduitEffectif, useReglages } from '../stores/reglages.js';
import { Link, useLocation } from 'react-router-dom';
import { anneeTexte, trouverSalle, useMusee } from '../stores/musee.js';
import { useInterets, useNomsInterets } from '../stores/interets.js';
import { useTitre } from '../hooks/useTitre.js';
import CarteOeuvre from '../components/CarteOeuvre.jsx';

const DEBUT = 2006;
const FIN = 2046;
const REPERES = [2006, 2011, 2016, 2021, 2026, 2031, 2036, 2041, 2046];
const position = (annee) => `${((annee - DEBUT) / (FIN - DEBUT)) * 100}%`;

// Nuage de points : une œuvre = un point-lien, empilé par année, à la couleur de sa salle.
function Axe({ oeuvres, salles, choisies, epoque }) {
  const anciennes = oeuvres.filter((o) => o.annee && o.annee < DEBUT);
  const [survol, setSurvol] = useState(null);
  const defilement = useRef(null);
  const mouvementReduit = useReglages(mouvementReduitEffectif);

  // L'axe défile jusqu'à la plage de l'époque réglée sur le cadran.
  useEffect(() => {
    const cadre = defilement.current;
    if (!epoque || !cadre) return;
    const temps = cadre.querySelector('.axe-temps');
    const gauche = epoque.debut == null
      ? cadre.scrollWidth
      : epoque.debut < DEBUT ? 0 : temps.offsetLeft + temps.offsetWidth * ((epoque.debut - DEBUT) / (FIN - DEBUT)) - 24;
    cadre.scrollTo({ left: Math.max(0, gauche), behavior: mouvementReduit ? 'auto' : 'smooth' });
  }, [epoque, mouvementReduit]);
  const piles = new Map();
  const points = oeuvres.map((o) => {
    const colonne = o.annee ?? 'jamais';
    const rang = piles.get(colonne) ?? 0;
    piles.set(colonne, rang + 1);
    return { o, rang, salle: trouverSalle(salles, o.salle) };
  });
  // Avant 2006, l'axe est comprimé : les œuvres se suivent à égale distance.
  const placeAncienne = (o) => `${((anciennes.indexOf(o) + 0.5) / anciennes.length) * 100}%`;
  const abscisse = (o) => {
    if (!o.annee) return '50%';
    return o.annee < DEBUT ? placeAncienne(o) : position(o.annee);
  };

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
      <div ref={defilement} className="axe-defilement" tabIndex={0} role="region" aria-label="Axe chronologique des œuvres, des origines à 2046">
        <div className="axe-toile">
          {anciennes.length > 0 && (
            <div className={`axe-origines${epoque && epoque.debut != null && epoque.debut < DEBUT ? ' axe-jamais-reglee' : ''}`}>
              <ul className="liste-nue">{points.filter((p) => p.o.annee && p.o.annee < DEBUT).map(point)}</ul>
              <div className="axe-reperes" aria-hidden="true">
                <span style={{ left: placeAncienne(anciennes[0]) }}>{anciennes[0].annee}</span>
                <span style={{ left: '50%' }}>Origines</span>
                <span style={{ left: placeAncienne(anciennes.at(-1)) }}>{anciennes.at(-1).annee}</span>
              </div>
            </div>
          )}
          <div className="axe-temps">
            {epoque && epoque.debut != null && epoque.debut >= DEBUT && (
              <span
                className="axe-epoque"
                style={{ left: position(epoque.debut), width: `${((epoque.fin - epoque.debut) / (FIN - DEBUT)) * 100}%` }}
                aria-hidden="true"
              />
            )}
            <span className="axe-aujourdhui" style={{ left: position(2026) }} aria-hidden="true">
              <span>2026 · aujourd'hui</span>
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
      <figcaption className="axe-lecture" aria-hidden="true">{survol ?? 'Chaque point est une œuvre.'}</figcaption>
    </figure>
  );
}

const PERIODES = [
  { type: 'reel', repere: '2006 → 2026', titre: 'Le réel', filtre: (o) => o.type === 'reel' && o.annee >= DEBUT },
  { type: 'futur', repere: '2026 → 2046', titre: 'Le futur plausible', filtre: (o) => o.type === 'futur' },
  { type: 'jamais', repere: 'Hors du temps', titre: 'Ce qui n\'arrivera sans doute jamais', filtre: (o) => o.type === 'jamais' },
];

// Les œuvres d'une période, rangées année par année avec le titre de l'année.
function ParAnnee({ oeuvres, titres }) {
  const groupes = new Map();
  for (const o of oeuvres) groupes.set(o.annee, [...(groupes.get(o.annee) ?? []), o]);
  if (groupes.has(null)) {
    return <ol className="grille-cartes">{oeuvres.map((o) => <li key={o.id}><CarteOeuvre oeuvre={o} /></li>)}</ol>;
  }
  return [...groupes].map(([annee, liste]) => {
    // Une année partagée entre le réel et le futur garde une seule ancre : la première.
    const titre = titres.find((a) => a.annee === annee)?.titre;
    return (
      <section key={annee} className="frise-annee" data-annee={annee} tabIndex={-1} aria-label={`Année ${annee}`}>
        <h3><span>{annee}</span> {titre}</h3>
        <ol className="grille-cartes">{liste.map((o) => <li key={o.id}><CarteOeuvre oeuvre={o} /></li>)}</ol>
      </section>
    );
  });
}

// L'époque des origines : son introduction, trois chiffres sourcés, puis ses œuvres.
function Origines({ epoque, oeuvres, titres }) {
  if (!epoque || !oeuvres.length) return null;
  return (
    <section className="section" aria-labelledby="titre-origines">
      <div className="section-titre">
        <h2 id="titre-origines">{epoque.nom}</h2>
        <p>{anneesTexte(epoque)}</p>
      </div>
      <p className="chapeau">{epoque.intro}</p>
      <Chiffres chiffres={epoque.chiffres} />
      <ParAnnee oeuvres={oeuvres} titres={titres} />
    </section>
  );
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
  const { hash } = useLocation();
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
  const origines = epoques.find((e) => e.comprimee);

  // « /frise#annee-2021 » mène aux œuvres de cette année.
  useEffect(() => {
    const annee = /^#annee-(\d{4})$/.exec(hash)?.[1];
    if (etat !== 'pret' || !annee) return undefined;
    const attente = setTimeout(() => {
      const cible = document.querySelector(`[data-annee="${annee}"]`);
      cible?.scrollIntoView();
      cible?.focus({ preventScroll: true });
    }, 50);
    return () => clearTimeout(attente);
  }, [etat, hash]);

  return (
    <div className="conteneur page">
      <h1>La frise du temps</h1>
      <p className="chapeau">Les origines, le réel jusqu'en 2026, puis un futur plausible.</p>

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
          {epoque && (
            <p className="frise-epoque">
              <strong>{epoque.nom}, {anneesTexte(epoque)}.</strong> {epoque.accroche}
            </p>
          )}
          <Axe oeuvres={oeuvres} salles={salles} choisies={choisies} epoque={epoque} />
          {epoque && !epoque.comprimee && <Chiffres chiffres={epoque.chiffres} />}
          <Origines epoque={origines} oeuvres={oeuvres.filter((o) => o.annee && o.annee < DEBUT)} titres={annees} />
          {PERIODES.map((p) => (
            <section key={p.type} className="section" aria-labelledby={`titre-${p.type}`}>
              <div className="section-titre">
                <h2 id={`titre-${p.type}`}>{p.titre}</h2>
                <p>{p.repere}</p>
              </div>
              <ParAnnee oeuvres={oeuvres.filter(p.filtre)} titres={annees} />
            </section>
          ))}
        </>
      )}
    </div>
  );
}
