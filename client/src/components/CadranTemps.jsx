import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useMusee } from '../stores/musee.js';
import { anneesTexte, epoqueDeLAnnee, graduation, regler, station, useEpoque } from '../stores/epoque.js';

const PAS_MOLETTE = 350; // ms entre deux époques à la molette
const DUREE_DEFILEMENT = 700; // ms de défilement des années pendant un voyage

/*
 * Le cadran du temps, façon bande radio : un vrai <input type="range"> (flèches = une année,
 * Page préc./suiv. = une époque) et, à côté, la liste des époques en boutons.
 * variante « page » : barre fixe en bas d'écran ; « visite » : un simple afficheur (année et
 * époque) dans l'interface de la galerie, qui déplie le cadran au clic ou au focus clavier.
 */
export default function CadranTemps({ variante = 'page' }) {
  const epoques = useMusee((s) => s.epoques);
  if (!epoques.length) return null;
  return <Cadran epoques={epoques} variante={variante} />;
}

function Cadran({ epoques, variante }) {
  const id = useEpoque((s) => s.id);
  const anneeReglee = useEpoque((s) => s.annee);
  const courante = epoques.find((e) => e.id === id) ?? epoques[0];
  const { min, fin, max, hors } = graduation(epoques);
  const calee = anneeReglee != null && epoqueDeLAnnee(epoques, anneeReglee).id === id
    ? anneeReglee
    : station(epoques, courante);
  const [valeur, setValeur] = useState(calee);
  const glisse = useRef(false);
  const derniere = useRef(calee);
  const barre = useRef(null);
  const bande = useRef(null);

  useEffect(() => {
    setValeur(calee);
    derniere.current = calee;
  }, [calee]);

  // Dans la visite, le cadran est replié.
  const compact = variante === 'visite';
  const [ouvert, setOuvert] = useState(false);
  const bloc = useRef(null);
  const bascule = useRef(null);
  const sansDeplier = useRef(false);
  const idPanneau = useId();

  useEffect(() => {
    if (!ouvert) return undefined;
    const ailleurs = (e) => !bloc.current.contains(e.target) && setOuvert(false);
    document.addEventListener('pointerdown', ailleurs);
    return () => document.removeEventListener('pointerdown', ailleurs);
  }, [ouvert]);

  function focusBascule(e) {
    if (!sansDeplier.current && e.target.matches(':focus-visible')) setOuvert(true);
    sansDeplier.current = false;
  }

  function toucheBloc(e) {
    if (e.key !== 'Escape' || !ouvert) return;
    e.preventDefault();
    e.stopPropagation(); // Échap ne replie que le cadran
    setOuvert(false);
    if (document.activeElement !== bascule.current) {
      sansDeplier.current = true;
      bascule.current.focus();
    }
  }

  // Sur écran étroit la liste défile : l'époque active reste visible.
  const liste = useRef(null);
  useEffect(() => {
    const cadre = liste.current;
    const bouton = cadre.querySelector('[aria-pressed="true"]');
    if (!bouton) return;
    const gauche = bouton.offsetLeft - cadre.offsetLeft - (cadre.clientWidth - bouton.offsetWidth) / 2;
    cadre.scrollLeft = Math.max(0, gauche);
  }, [id, ouvert]);

  // Pendant un voyage, le compteur défile de l'ancienne année à la nouvelle.
  const voyage = useEpoque((s) => s.voyage);
  const [defile, setDefile] = useState(null);
  useEffect(() => {
    if (!voyage || performance.now() - voyage.heure > 200) return undefined;
    let image;
    const avancer = (maintenant) => {
      const p = Math.min(1, Math.max(0, (maintenant - voyage.heure) / DUREE_DEFILEMENT));
      setDefile(p < 1 ? Math.round(voyage.de + (voyage.vers - voyage.de) * (1 - (1 - p) ** 3)) : null);
      if (p < 1) image = requestAnimationFrame(avancer);
    };
    image = requestAnimationFrame(avancer);
    return () => {
      cancelAnimationFrame(image);
      setDefile(null);
    };
  }, [voyage]);

  const sous = epoqueDeLAnnee(epoques, valeur);
  const compteur = defile ?? valeur;
  const lecture = hors && compteur > fin ? '∅' : String(compteur);
  const pour = (annee) => ((annee - min) / (max - min)) * 100;
  const borne = (p) => Math.min(100, Math.max(0, p));

  function valider(annee) {
    derniere.current = annee;
    setValeur(annee);
    regler(epoqueDeLAnnee(epoques, annee), annee);
  }
  const allerA = (e) => valider(station(epoques, e));

  function sauter(sens) {
    const rang = epoques.indexOf(epoqueDeLAnnee(epoques, derniere.current));
    const cible = epoques[Math.min(epoques.length - 1, Math.max(0, rang + sens))];
    allerA(cible);
  }

  function touche(e) {
    if (e.key !== 'PageUp' && e.key !== 'PageDown') return;
    e.preventDefault();
    sauter(e.key === 'PageUp' ? 1 : -1);
  }

  // En glissant, l'aiguille suit ; en lâchant, elle se cale sur la station la plus proche.
  function saisir() {
    glisse.current = true;
    const lacher = () => {
      window.removeEventListener('pointerup', lacher);
      window.removeEventListener('pointercancel', lacher);
      // Laisse au navigateur le temps de livrer la dernière valeur du curseur.
      setTimeout(() => {
        glisse.current = false;
        allerA(epoqueDeLAnnee(epoques, derniere.current));
      }, 0);
    };
    window.addEventListener('pointerup', lacher);
    window.addEventListener('pointercancel', lacher);
  }

  function changer(e) {
    const annee = Number(e.target.value);
    if (glisse.current) {
      derniere.current = annee;
      setValeur(annee);
    } else valider(annee);
  }

  // Molette sur la bande : une époque à la fois, sans faire défiler la page.
  const sautRef = useRef(sauter);
  sautRef.current = sauter;
  useEffect(() => {
    const element = bande.current;
    let dernierSaut = 0;
    function molette(e) {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!delta || e.ctrlKey) return;
      e.preventDefault();
      if (e.timeStamp - dernierSaut < PAS_MOLETTE) return;
      dernierSaut = e.timeStamp;
      sautRef.current(delta > 0 ? 1 : -1);
    }
    element.addEventListener('wheel', molette, { passive: false });
    return () => element.removeEventListener('wheel', molette);
  }, []);

  // La barre fixe réserve sa hauteur en bas de page pour ne rien masquer.
  useLayoutEffect(() => {
    if (variante !== 'page') return undefined;
    const racine = document.documentElement;
    const mesurer = () => racine.style.setProperty('--cadran-h', `${barre.current.offsetHeight}px`);
    mesurer();
    const observateur = new ResizeObserver(mesurer);
    observateur.observe(barre.current);
    return () => {
      observateur.disconnect();
      racine.style.removeProperty('--cadran-h');
    };
  }, [variante]);

  const reperes = [];
  for (let a = min; a <= fin; a += 1) if ((a - min) % 10 === 0 && (!hors || fin - a > 2)) reperes.push(a);

  const cadran = (
    <section
      ref={barre}
      id={idPanneau}
      className={`cadran cadran-${variante}`}
      aria-label="Cadran du temps"
      hidden={compact && !ouvert}
    >
      <p className="cadran-lecture" aria-hidden="true">{lecture}</p>

      <div className="cadran-bande" ref={bande}>
        <div className="cadran-echelle" aria-hidden="true">
          {epoques.map((e) => {
            const gauche = borne(pour(e.debut == null ? max - 0.5 : e.debut - 0.5));
            const droite = borne(pour(e.debut == null ? max : e.fin + 0.5));
            return (
              <span
                key={e.id}
                className={`cadran-plage${e.id === sous.id ? ' cadran-plage-active' : ''}`}
                style={{ left: `${gauche}%`, width: `${droite - gauche}%` }}
              >
                {e.debut != null && <span>{e.nom}</span>}
              </span>
            );
          })}
          <span className="cadran-traits" style={{ '--annees': max - min }} />
          {reperes.map((a) => <span key={a} className="cadran-repere" style={{ left: `${pour(a)}%` }}>{a}</span>)}
          {hors && <span className="cadran-repere" style={{ left: '100%' }}>∅</span>}
          <span className="cadran-aiguille" style={{ left: `${pour(valeur)}%` }} />
        </div>
        <input
          type="range"
          className="cadran-molette"
          min={min}
          max={max}
          step={1}
          value={valeur}
          aria-label="Cadran du temps : régler l'année"
          aria-valuetext={hors && valeur > fin ? `${hors.nom}, sans date` : `${valeur}, ${sous.nom}`}
          onChange={changer}
          onKeyDown={touche}
          onPointerDown={saisir}
        />
      </div>

      <ul ref={liste} className="liste-nue cadran-epoques" aria-label="Époques">
        {epoques.map((e) => (
          <li key={e.id}>
            <button type="button" aria-pressed={e.id === id} title={e.accroche} onClick={() => allerA(e)}>
              {e.nom}
              <span className="visuellement-cache">, {anneesTexte(e)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );

  if (!compact) return cadran;

  return (
    <div
      ref={bloc}
      className="cadran-bloc"
      onKeyDown={toucheBloc}
      onBlur={(e) => e.relatedTarget && !bloc.current.contains(e.relatedTarget) && setOuvert(false)}
    >
      <button
        ref={bascule}
        type="button"
        className="cadran-resume"
        aria-expanded={ouvert}
        aria-controls={idPanneau}
        onFocus={focusBascule}
        onClick={() => setOuvert((o) => !o)}
      >
        <span className="visuellement-cache">Cadran du temps : </span>
        <span className="cadran-resume-annee">{lecture}</span>
        <span className="cadran-resume-nom">{courante.nom}</span>
        <span className="cadran-resume-signe" aria-hidden="true">{ouvert ? '▾' : '▴'}</span>
      </button>
      {cadran}
    </div>
  );
}
