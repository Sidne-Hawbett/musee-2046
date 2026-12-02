import { useEffect, useRef, useState } from 'react';
import { anneesTexte, dansEpoque, useEpoque, useEpoqueCourante } from '../stores/epoque.js';
import { mouvementReduitEffectif, useReglages } from '../stores/reglages.js';
import { Link } from 'react-router-dom';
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
      : temps.offsetLeft + temps.offsetWidth * ((epoque.debut - DEBUT) / (FIN - DEBUT)) - 24;
    cadre.scrollTo({ left: Math.max(0, gauche), behavior: mouvementReduit ? 'auto' : 'smooth' });
  }, [epoque, mouvementReduit]);
  const piles = new Map();
  const points = oeuvres.map((o) => {
    const colonne = o.annee ?? 'jamais';
    const rang = piles.get(colonne) ?? 0;
    piles.set(colonne, rang + 1);
    return { o, rang, salle: trouverSalle(salles, o.salle) };
  });

  const point = ({ o, rang, salle }) => {
    const pourVous = choisies.includes(o.salle);
    const montrer = () => setSurvol(`${anneeTexte(o)} · ${o.titre} · ${salle?.nom}`);
    return (
      <li key={o.id} style={{ left: o.annee ? position(o.annee) : '50%', '--rang': rang, '--salle': salle?.couleur }}>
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
        <div className="axe-toile">
          <div className="axe-temps">
            {epoque && epoque.debut != null && (
              <span
                className="axe-epoque"
                style={{ left: position(epoque.debut), width: `${((epoque.fin - epoque.debut) / (FIN - DEBUT)) * 100}%` }}
                aria-hidden="true"
              />
            )}
            <span className="axe-aujourdhui" style={{ left: position(2026) }} aria-hidden="true">
              <span>2026 · aujourd'hui</span>
            </span>
            <ul className="liste-nue">{points.filter((p) => p.o.annee).map(point)}</ul>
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
      <p className="axe-lecture" aria-hidden="true">{survol ?? 'Chaque point est une œuvre : survolez-le ou ouvrez-le.'}</p>
      <figcaption>
        <ul className="liste-nue legende-salles">
          {salles.map((s) => (
            <li key={s.id} style={{ '--salle': s.couleur }}>
              {s.nom}{choisies.includes(s.id) && ' ★'}
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}

const PERIODES = [
  { type: 'reel', repere: '2006 → 2026', titre: 'Le réel' },
  { type: 'futur', repere: '2026 → 2046', titre: 'Le futur plausible' },
  { type: 'jamais', repere: 'Hors du temps', titre: 'Ce qui n\'arrivera sans doute jamais' },
];

export default function Frise() {
  useTitre('Frise 2006–2046');
  const etat = useMusee((s) => s.etat);
  const oeuvres = useMusee((s) => s.oeuvres);
  const salles = useMusee((s) => s.salles);
  const choisies = useInterets((s) => s.salles);
  const noms = useNomsInterets();
  const courante = useEpoqueCourante();
  const reglee = useEpoque((s) => s.choisie);
  const epoque = reglee ? courante : undefined;

  return (
    <div className="conteneur page">
      <p className="surtitre">La collection</p>
      <h1>Frise 2006–2046</h1>
      <p className="chapeau">
        Le couloir central du musée. À gauche de 2026, la réalité vérifiée et sourcée. Après
        2026, un futur plausible : chaque invention part d'une technologie qui existe déjà.
      </p>

      {choisies.length > 0 && (
        <p>
          <strong>★ Mises en avant pour vous : {noms.join(', ')}.</strong>{' '}
          <Link to="/#interets">Modifier mes centres d'intérêt</Link>
        </p>
      )}

      {etat !== 'pret' ? (
        <p className="etat-chargement" role="status">Chargement de la frise…</p>
      ) : (
        <>
          {epoque && (
            <p className="frise-epoque">
              <strong>Cadran réglé sur « {epoque.nom} » ({anneesTexte(epoque)}).</strong> {epoque.accroche}
            </p>
          )}
          <Axe oeuvres={oeuvres} salles={salles} choisies={choisies} epoque={epoque} />
          {PERIODES.map((p) => (
            <section key={p.type} className="section" aria-labelledby={`titre-${p.type}`}>
              <div className="section-titre">
                <p className="surtitre">{p.repere}</p>
                <h2 id={`titre-${p.type}`}>{p.titre}</h2>
              </div>
              <ol className="grille-cartes">
                {oeuvres.filter((o) => o.type === p.type).map((o) => (
                  <li key={o.id}><CarteOeuvre oeuvre={o} /></li>
                ))}
              </ol>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
