import { useEffect, useRef, useState } from 'react';
import { anneesTexte, dansEpoque, regler, station, useEpoque, useEpoqueCourante } from '../stores/epoque.js';
import { mouvementReduitEffectif, useReglages } from '../stores/reglages.js';
import { Link, useLocation } from 'react-router-dom';
import { anneeTexte, trouverSalle, useMusee } from '../stores/musee.js';
import { useInterets, useNomsInterets } from '../stores/interets.js';
import { useTitre } from '../hooks/useTitre.js';
import CarteOeuvre from '../components/CarteOeuvre.jsx';
import { AnneeRiche } from '../components/ElementRiche.jsx';

const DEBUT = 2006;
const FIN = 2046;
const REPERES = [2006, 2011, 2016, 2021, 2026, 2031, 2036, 2041, 2046];
const part = (annee) => Math.min(100, Math.max(0, ((annee - DEBUT) / (FIN - DEBUT)) * 100));
const position = (annee) => `${part(annee)}%`;

// Les époques au-dessus de l'axe : sur la frise, ce sont elles le sélecteur.
function ChoixEpoque({ epoques }) {
  const id = useEpoque((s) => s.id);
  const bouton = (e, style) => (
    <button key={e.id} type="button" style={style} aria-pressed={e.id === id} onClick={() => regler(e, station(epoques, e))}>
      <strong>{e.nom}</strong>
      <span>{anneesTexte(e)}</span>
    </button>
  );
  const origines = epoques.find((e) => e.comprimee);
  const datees = epoques.filter((e) => e.debut != null && !e.comprimee);
  const hors = epoques.find((e) => e.debut == null);
  return (
    <div className="axe-selecteur" role="group" aria-label="Choisir une époque">
      {origines && <div className="axe-selecteur-origines">{bouton(origines)}</div>}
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

// Nuage de points : une œuvre = un point-lien, empilé par année, à la couleur de sa salle.
function Axe({ oeuvres, salles, epoques, choisies, epoque }) {
  const anciennes = oeuvres.filter((o) => o.annee && o.annee < DEBUT);
  const [survol, setSurvol] = useState(null);
  const defilement = useRef(null);
  const mouvementReduit = useReglages(mouvementReduitEffectif);

  // Sur écran étroit, l'axe défile jusqu'à l'époque réglée.
  useEffect(() => {
    const cadre = defilement.current;
    if (!epoque || !cadre) return;
    const temps = cadre.querySelector('.axe-temps');
    const gauche = epoque.debut == null
      ? cadre.scrollWidth
      : epoque.debut < DEBUT ? 0 : temps.offsetLeft + temps.offsetWidth * (part(epoque.debut) / 100) - 24;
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
        <ChoixEpoque epoques={epoques} />
        <div className="axe-toile">
          {anciennes.length > 0 && (
            <div className={`axe-origines${epoque && epoque.debut != null && epoque.debut < DEBUT ? ' axe-jamais-reglee' : ''}`}>
              <ul className="liste-nue">{points.filter((p) => p.o.annee && p.o.annee < DEBUT).map(point)}</ul>
              <div className="axe-reperes" aria-hidden="true">
                <span style={{ left: placeAncienne(anciennes[0]) }}>{anciennes[0].annee}</span>
                <span style={{ left: placeAncienne(anciennes.at(-1)) }}>{anciennes.at(-1).annee}</span>
              </div>
            </div>
          )}
          <div className="axe-temps">
            {epoque && epoque.debut != null && epoque.debut >= DEBUT && (
              <span
                className="axe-epoque"
                style={{ left: position(epoque.debut - 0.5), width: `${part(epoque.fin + 0.5) - part(epoque.debut - 0.5)}%` }}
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
      <figcaption className="axe-lecture" aria-hidden="true">{survol ?? 'Chaque point est une œuvre. Les époques, au-dessus, règlent le musée.'}</figcaption>
    </figure>
  );
}

// L'index des années : à côté de la liste (au-dessus sur petit écran), il suit la lecture.
function IndexAnnees({ annees, oeuvres }) {
  const [courant, setCourant] = useState(null);
  const nav = useRef(null);

  useEffect(() => {
    let image = 0;
    const mesurer = () => {
      image = 0;
      let cle = null;
      for (const s of document.querySelectorAll('.frise-corps [data-index]')) {
        if (s.getBoundingClientRect().top < window.innerHeight * 0.35) cle = s.dataset.index;
      }
      setCourant(cle);
    };
    const suivre = () => { image ||= requestAnimationFrame(mesurer); };
    mesurer();
    window.addEventListener('scroll', suivre, { passive: true });
    return () => {
      window.removeEventListener('scroll', suivre);
      cancelAnimationFrame(image);
    };
  }, []);

  // L'année lue reste visible dans l'index, sans faire bouger la page.
  useEffect(() => {
    const cadre = nav.current;
    const lien = cadre.querySelector('[aria-current]');
    if (!lien) return;
    const c = cadre.getBoundingClientRect();
    const l = lien.getBoundingClientRect();
    if (l.left < c.left || l.right > c.right) cadre.scrollLeft += l.left - c.left - (c.width - l.width) / 2;
    if (l.top < c.top || l.bottom > c.bottom) cadre.scrollTop += l.top - c.top - (c.height - l.height) / 2;
  }, [courant]);

  const lien = (cle, texte, liste) => liste.length > 0 && (
    <li key={cle}>
      <AnneeRiche
        comme={Link}
        to={`#annee-${cle}`}
        replace
        titre={texte}
        oeuvres={liste}
        courant={String(cle) === courant}
        aria-current={String(cle) === courant ? 'location' : undefined}
      />
    </li>
  );

  return (
    <nav ref={nav} className="frise-index" aria-label="Index des années">
      <ul className="liste-nue">
        {lien('origines', 'Origines', oeuvres.filter((o) => o.annee && o.annee < DEBUT))}
        {annees.map((a) => lien(a, a, oeuvres.filter((o) => o.annee === a)))}
        {lien('jamais', 'Jamais', oeuvres.filter((o) => !o.annee))}
      </ul>
    </nav>
  );
}

const PERIODES = [
  { type: 'reel', repere: '2006 → 2026', titre: 'Le réel', filtre: (o) => o.type === 'reel' && o.annee >= DEBUT },
  { type: 'futur', repere: '2026 → 2046', titre: 'Le futur plausible', filtre: (o) => o.type === 'futur' },
  { type: 'jamais', repere: 'Hors du temps', titre: 'Ce qui n\'arrivera sans doute jamais', filtre: (o) => o.type === 'jamais' },
];

const cleDe = (o) => o.annee ?? 'jamais';

/*
 * Les œuvres d'une période, année par année. À gauche, le grand millésime, qui reste en vue ;
 * à droite les œuvres : une seule en vedette, deux ou trois côte à côte, au-delà une vedette
 * puis les autres. « ancres » : les années dont cette liste porte l'adresse (#annee-2021).
 */
function ParAnnee({ oeuvres, titres, ancres, index }) {
  const groupes = new Map();
  for (const o of oeuvres) groupes.set(cleDe(o), [...(groupes.get(cleDe(o)) ?? []), o]);
  return [...groupes].map(([cle, liste]) => {
    const n = liste.length;
    const jamais = cle === 'jamais';
    const titre = jamais ? 'Hors du temps' : titres.find((a) => a.annee === cle)?.titre;
    const ancre = !ancres || ancres.has(cle);
    const idTitre = `titre-annee-${cle}${ancre ? '' : '-bis'}`;
    const forme = n === 1 ? 'une' : n === 2 ? 'deux' : n === 3 ? 'trois' : 'plusieurs';
    // Après la vedette : une rangée de trois ou quatre.
    const colonnes = n - 1 <= 4 ? n - 1 : (n - 1) % 4 === 0 ? 4 : 3;
    return (
      <section
        key={cle}
        id={ancre ? `annee-${cle}` : undefined}
        data-annee={ancre ? cle : undefined}
        data-index={index ?? cle}
        className={`frise-annee annee-${forme}`}
        tabIndex={-1}
        aria-labelledby={idTitre}
      >
        <div className="frise-repere">
          <h3 id={idTitre}>
            <span className="frise-numero">{jamais ? 'Jamais' : cle}</span>
            {titre && <span className="frise-titre">{titre}</span>}
          </h3>
        </div>
        <ol className="frise-oeuvres" style={forme === 'plusieurs' ? { '--colonnes': colonnes } : undefined}>
          {liste.map((o, i) => (
            <li key={o.id}>
              <CarteOeuvre oeuvre={o} niveau={4} vedette={n === 1 || (n >= 4 && i === 0)} />
            </li>
          ))}
        </ol>
      </section>
    );
  });
}

// L'époque des origines : son introduction, trois chiffres sourcés, puis ses œuvres.
function Origines({ epoque, oeuvres, titres }) {
  if (!epoque || !oeuvres.length) return null;
  return (
    <section id="annee-origines" data-annee="origines" data-index="origines" tabIndex={-1} className="frise-periode" aria-labelledby="titre-origines">
      <div className="section-titre">
        <h2 id="titre-origines">{epoque.nom}</h2>
        <p>{anneesTexte(epoque)}</p>
      </div>
      <p className="chapeau">{epoque.intro}</p>
      <Chiffres chiffres={epoque.chiffres} />
      <ParAnnee oeuvres={oeuvres} titres={titres} index="origines" />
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
  const origines = epoques.find((e) => e.comprimee);

  // « /frise#annee-2021 » (ou -origines, -jamais) mène à cet endroit de la liste.
  useEffect(() => {
    const cle = /^#annee-(\d{4}|origines|jamais)$/.exec(hash)?.[1];
    if (etat !== 'pret' || !cle) return undefined;
    const attente = setTimeout(() => {
      const cible = document.querySelector(`[data-annee="${cle}"]`);
      cible?.scrollIntoView();
      cible?.focus({ preventScroll: true });
    }, 50);
    return () => clearTimeout(attente);
  }, [etat, hash, key]);

  // Une année partagée entre le réel et le futur n'a qu'une adresse : la première.
  const prises = new Set();
  const periodes = PERIODES.map((p) => {
    const liste = oeuvres.filter(p.filtre);
    const ancres = new Set(liste.map(cleDe).filter((c) => !prises.has(c)));
    ancres.forEach((c) => prises.add(c));
    return { ...p, liste, ancres };
  });
  const indexees = [...prises].filter((c) => typeof c === 'number').sort((a, b) => a - b);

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
          <Axe oeuvres={oeuvres} salles={salles} epoques={epoques} choisies={choisies} epoque={epoque} />
          {epoque && (
            <p className="frise-epoque">
              <strong>{epoque.nom}, {anneesTexte(epoque)}.</strong> {epoque.accroche}
            </p>
          )}
          {epoque && !epoque.comprimee && <Chiffres chiffres={epoque.chiffres} />}
          <div className="frise-corps">
            <IndexAnnees annees={indexees} oeuvres={oeuvres} />
            <div className="frise-liste">
              <Origines epoque={origines} oeuvres={oeuvres.filter((o) => o.annee && o.annee < DEBUT)} titres={annees} />
              {periodes.map((p) => (
                <section key={p.type} className="frise-periode" aria-labelledby={`titre-${p.type}`}>
                  <div className="section-titre">
                    <h2 id={`titre-${p.type}`}>{p.titre}</h2>
                    <p>{p.repere}</p>
                  </div>
                  <ParAnnee oeuvres={p.liste} titres={annees} ancres={p.ancres} />
                </section>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
