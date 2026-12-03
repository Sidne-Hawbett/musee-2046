import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMusee } from '../stores/musee.js';
import { anneesTexte, epoqueDeLAnnee, graduation, rangDe, regler, station, useEpoque } from '../stores/epoque.js';

const PAS_MOLETTE = 350; // ms entre deux époques à la molette
const DUREE_DEFILEMENT = 700; // ms de défilement des années pendant un voyage

/*
 * Le cadran du temps, façon bande radio : un vrai <input type="range"> (flèches = une année,
 * Page préc./suiv. = une époque) et la liste des époques.
 * variante « hero » : déplié en grand dans la tête de l'accueil ; « puce » : bouton de
 * l'en-tête qui ouvre le cadran en volet ; « visite » : ligne sous la barre de la galerie,
 * qui se déplie au clic ou au focus clavier.
 */
export default function CadranTemps({ variante = 'visite' }) {
  const epoques = useMusee((s) => s.epoques);
  if (!epoques.length) return null;
  return <Cadran epoques={epoques} variante={variante} />;
}

function Cadran({ epoques, variante }) {
  const id = useEpoque((s) => s.id);
  const anneeReglee = useEpoque((s) => s.annee);
  const courante = epoques.find((e) => e.id === id) ?? epoques[0];
  const { crans, fin, hors } = graduation(epoques);
  const oeuvres = useMusee((s) => s.oeuvres);
  const annees = useMusee((s) => s.annees);
  const calee = anneeReglee != null && epoqueDeLAnnee(epoques, anneeReglee).id === id
    ? anneeReglee
    : station(epoques, courante);
  const [valeur, setValeur] = useState(calee);
  const glisse = useRef(false);
  const derniere = useRef(calee);
  const bande = useRef(null);

  useEffect(() => {
    setValeur(calee);
    derniere.current = calee;
  }, [calee]);

  const [ouvert, setOuvert] = useState(false);
  const enHero = variante === 'hero';
  const bloc = useRef(null);
  const bascule = useRef(null);
  const sansDeplier = useRef(false);
  const idPanneau = useId();

  useEffect(() => {
    if (!ouvert) return undefined;
    const ailleurs = (e) => !bloc.current.contains(e.target) && setOuvert(false);
    // Échap referme aussi le volet quand le focus l'a quitté (clic sur un texte du volet).
    const echap = (e) => {
      if (variante !== 'puce' || e.key !== 'Escape' || bloc.current.contains(e.target)) return;
      setOuvert(false);
      bascule.current.focus();
    };
    document.addEventListener('pointerdown', ailleurs);
    document.addEventListener('keydown', echap);
    return () => {
      document.removeEventListener('pointerdown', ailleurs);
      document.removeEventListener('keydown', echap);
    };
  }, [ouvert, variante]);

  function focusBascule(e) {
    if (variante === 'visite' && !sansDeplier.current && e.target.matches(':focus-visible')) setOuvert(true);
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
      sansDeplier.current = false;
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
  const dernierCran = crans.length - 1;
  const place = (rang) => Math.min(100, Math.max(0, (rang / dernierCran) * 100));
  const pour = (annee) => place(rangDe(crans, annee));

  // L'année sur laquelle le cadran est arrêté : son titre et ses œuvres.
  const duMoment = valeur > fin ? [] : oeuvres.filter((o) => o.annee === valeur);
  const titreAnnee = annees.find((a) => a.annee === valeur)?.titre
    ?? (duMoment.length === 1 ? duMoment[0].titre : '');
  const compte = `${duMoment.length} œuvre${duMoment.length > 1 ? 's' : ''}`;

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

  // En glissant, l'aiguille suit ; en lâchant, elle s'arrête sur l'année atteinte.
  function saisir() {
    glisse.current = true;
    const lacher = () => {
      window.removeEventListener('pointerup', lacher);
      window.removeEventListener('pointercancel', lacher);
      // Laisse au navigateur le temps de livrer la dernière valeur du curseur.
      setTimeout(() => {
        glisse.current = false;
        valider(derniere.current);
      }, 0);
    };
    window.addEventListener('pointerup', lacher);
    window.addEventListener('pointercancel', lacher);
  }

  function changer(e) {
    const annee = crans[Number(e.target.value)];
    if (glisse.current) {
      derniere.current = annee;
      setValeur(annee);
    } else valider(annee);
  }

  // Molette sur la bande : une époque à la fois, sans faire défiler la page.
  const sautRef = useRef(sauter);
  sautRef.current = sauter;
  useEffect(() => {
    // En héro, la molette doit continuer à faire défiler la page.
    if (enHero) return undefined;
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
  }, [enHero]);

  const reperes = crans.filter((a, i) => i === 0 || (a >= 2006 && a <= fin - 3 && (a - 2006) % 10 === 0));

  const cadran = (
    <section id={idPanneau} className="cadran" aria-label="Cadran du temps" hidden={!enHero && !ouvert}>
      {enHero && (
        <p className="cadran-lecture">
          <span className="cadran-resume-annee">{lecture}</span>
          <span className="cadran-resume-nom">{courante.nom}</span>
        </p>
      )}
      <div className="cadran-bande" ref={bande}>
        <div className="cadran-echelle" aria-hidden="true">
          {epoques.map((e) => {
            const rangs = crans.flatMap((a, i) => (epoqueDeLAnnee(epoques, a).id === e.id ? [i] : []));
            const gauche = place(rangs[0] - 0.5);
            const droite = place(rangs.at(-1) + 0.5);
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
          <span className="cadran-traits" style={{ '--annees': dernierCran }} />
          {reperes.map((a) => <span key={a} className="cadran-repere" style={{ left: `${pour(a)}%` }}>{a}</span>)}
          {hors && <span className="cadran-repere" style={{ left: '100%' }}>∅</span>}
          <span className="cadran-aiguille" style={{ left: `${pour(valeur)}%` }} />
        </div>
        <input
          type="range"
          className="cadran-molette"
          min={0}
          max={dernierCran}
          step={1}
          value={rangDe(crans, valeur)}
          aria-label="Cadran du temps : régler l'année"
          aria-valuetext={hors && valeur > fin
            ? `${hors.nom}, sans date`
            : `${valeur}, ${sous.nom}${titreAnnee ? `. ${titreAnnee}, ${compte}` : ''}`}
          onChange={changer}
          onKeyDown={touche}
          onPointerDown={saisir}
        />
      </div>

      {/* En héro, la ligne reste : la page ne saute pas d'une année à l'autre. */}
      {enHero && duMoment.length === 0 && (
        <div className="cadran-annee">
          <p><span>{valeur > fin ? 'Les rêves sans date.' : `Aucune œuvre en ${valeur}.`}</span></p>
        </div>
      )}
      {duMoment.length > 0 && (
        <div className="cadran-annee">
          <p><strong>{valeur}</strong> {titreAnnee} <span>· {compte}</span></p>
          <p className="cadran-annee-liens">
            <Link to={`/frise#annee-${valeur}`} onClick={() => setOuvert(false)}>Voir dans la frise</Link>
            <Link to={`/visite/${duMoment[0].salle}/${duMoment[0].id}`} onClick={() => setOuvert(false)}>Visiter</Link>
          </p>
        </div>
      )}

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

  if (enHero) {
    return (
      <div ref={bloc} className="cadran-bloc cadran-bloc-hero">
        <div className="conteneur">{cadran}</div>
      </div>
    );
  }

  const puce = variante === 'puce';
  return (
    <div
      ref={bloc}
      className={`cadran-bloc cadran-bloc-${variante}`}
      onKeyDown={toucheBloc}
      onBlur={(e) => e.relatedTarget && !bloc.current.contains(e.relatedTarget) && setOuvert(false)}
    >
      <button
        ref={bascule}
        type="button"
        className={puce ? 'cadran-puce' : 'cadran-resume'}
        aria-expanded={ouvert}
        aria-controls={idPanneau}
        onFocus={focusBascule}
        onClick={() => setOuvert((o) => !o)}
      >
        {!puce && <span className="cadran-ligne" aria-hidden="true"><span style={{ left: `${pour(valeur)}%` }} /></span>}
        <span className="visuellement-cache">Cadran du temps : </span>
        <span className="cadran-resume-annee">{lecture}</span>
        {puce && <span aria-hidden="true">·</span>}
        <span className="cadran-resume-nom">{courante.nom}</span>
        {puce
          ? <span className="cadran-puce-fleche" aria-hidden="true">{ouvert ? '▴' : '▾'}</span>
          : <span className="cadran-resume-action">{ouvert ? 'Fermer' : 'Changer d\'époque'}</span>}
      </button>
      {cadran}
    </div>
  );
}
