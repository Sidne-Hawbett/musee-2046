import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BoutonFermer } from './Panneau.jsx';
import { useMusee } from '../stores/musee.js';
import { mouvementReduitEffectif, useReglages } from '../stores/reglages.js';
import { epoqueDeLAnnee, graduation, rangDe, regler, station, useEpoque } from '../stores/epoque.js';

const PAS_MOLETTE = 350; // ms entre deux époques à la molette
const DUREE_DEFILEMENT = 700; // ms de défilement des années pendant un voyage

/*
 * Le cadran du temps, comme un vieux poste de radio. Il n'existe que dans la visite immersive.
 * Replié : une ligne (l'année sur un petit afficheur, l'époque, la progression) ; au clic ou
 * au focus clavier, le poste se déplie. La bande est un vrai <input type="range"> : flèches =
 * une année, Page préc./suiv. = une époque, Échap replie.
 */
export default function CadranTemps(props) {
  const epoques = useMusee((s) => s.epoques);
  if (!epoques.length) return null;
  return <Cadran epoques={epoques} {...props} />;
}

const DUREE_PAS = 450; // ms de défilement des chiffres d'une œuvre à l'autre

// « avis » : ce que la visite répond à un réglage sans œuvre ; « onRepli » : le poste se replie.
function Cadran({ epoques, avis = null, onRepli }) {
  const visite = useEpoque((s) => s.visite);
  const idCadran = useEpoque((s) => s.id);
  const id = visite?.id ?? idCadran;
  const anneeReglee = useEpoque((s) => s.annee);
  const courante = epoques.find((e) => e.id === id) ?? epoques[0];
  const { crans, fin, hors } = graduation(epoques);
  const oeuvres = useMusee((s) => s.oeuvres);
  const annees = useMusee((s) => s.annees);
  const reglee = anneeReglee != null && epoqueDeLAnnee(epoques, anneeReglee).id === id
    ? anneeReglee
    : station(epoques, courante);
  // Dans la visite, le cadran est calé sur l'œuvre regardée ; à l'entrée d'une salle, il montre
  // les années de ses œuvres ; sinon, le dernier réglage.
  const entree = visite && 'plage' in visite ? visite : null;
  let calee = reglee;
  if (entree) calee = entree.plage?.[0] ?? fin + 1;
  else if (visite) calee = visite.annee ?? fin + 1;
  const [valeur, setValeur] = useState(calee);
  const glisse = useRef(false);
  const derniere = useRef(calee);
  const bande = useRef(null);

  useEffect(() => {
    setValeur(calee);
    derniere.current = calee;
  }, [calee]);

  const [ouvert, setOuvert] = useState(false);
  const repli = useRef(onRepli);
  repli.current = onRepli;
  const etaitOuvert = useRef(false);
  useEffect(() => {
    if (etaitOuvert.current && !ouvert) repli.current?.();
    etaitOuvert.current = ouvert;
  }, [ouvert]);
  const [dit, setDit] = useState(''); // l'année lue après « époque précédente / suivante »
  const bloc = useRef(null);
  const bascule = useRef(null);
  const sansDeplier = useRef(false);
  const idPanneau = useId();

  // Replie le poste et rend le focus à la ligne, sans qu'il se rouvre aussitôt.
  function refermer() {
    setOuvert(false);
    if (document.activeElement === bascule.current) return;
    sansDeplier.current = true;
    bascule.current.focus();
    sansDeplier.current = false;
  }
  const fermeture = useRef(refermer);
  fermeture.current = refermer;

  useEffect(() => {
    if (!ouvert) {
      setDit('');
      return undefined;
    }
    const ailleurs = (e) => !bloc.current.contains(e.target) && setOuvert(false);
    // Échap referme aussi le poste quand le focus l'a quitté (clic sur un texte du panneau).
    const echap = (e) => {
      if (e.key !== 'Escape' || bloc.current.contains(e.target) || document.querySelector('dialog[open]')) return;
      fermeture.current();
    };
    document.addEventListener('pointerdown', ailleurs);
    document.addEventListener('keydown', echap);
    return () => {
      document.removeEventListener('pointerdown', ailleurs);
      document.removeEventListener('keydown', echap);
    };
  }, [ouvert]);

  function focusBascule(e) {
    if (!sansDeplier.current && e.target.matches(':focus-visible')) setOuvert(true);
    sansDeplier.current = false;
  }

  function toucheBloc(e) {
    if (e.key !== 'Escape' || !ouvert) return;
    e.preventDefault();
    e.stopPropagation(); // Échap ne replie que le cadran
    refermer();
  }

  // D'une œuvre à l'autre, les chiffres défilent jusqu'à la nouvelle année.
  const reduit = useReglages(mouvementReduitEffectif);
  const [roule, setRoule] = useState(null);
  const montree = useRef(calee);
  useEffect(() => {
    const de = montree.current;
    montree.current = calee;
    if (reduit || !visite || entree || de === calee) return undefined;
    const depart = performance.now();
    let image;
    const avancer = (maintenant) => {
      const p = Math.min(1, Math.max(0, (maintenant - depart) / DUREE_PAS));
      setRoule(p < 1 ? Math.round(de + (calee - de) * (1 - (1 - p) ** 3)) : null);
      if (p < 1) image = requestAnimationFrame(avancer);
    };
    setRoule(de);
    image = requestAnimationFrame(avancer);
    return () => {
      cancelAnimationFrame(image);
      setRoule(null);
    };
  }, [calee]);

  // Pendant un voyage, le compteur défile de l'ancienne année à celle où le cadran arrive.
  const voyage = useEpoque((s) => s.voyage);
  const [defile, setDefile] = useState(null);
  const arrivee = useRef(calee);
  arrivee.current = calee;
  useEffect(() => {
    if (!voyage || performance.now() - voyage.heure > 200) return undefined;
    let image;
    const avancer = (maintenant) => {
      const p = Math.min(1, Math.max(0, (maintenant - voyage.heure) / DUREE_DEFILEMENT));
      setDefile(p < 1 ? Math.round(voyage.de + (arrivee.current - voyage.de) * (1 - (1 - p) ** 3)) : null);
      if (p < 1) image = requestAnimationFrame(avancer);
    };
    image = requestAnimationFrame(avancer);
    return () => {
      cancelAnimationFrame(image);
      setDefile(null);
    };
  }, [voyage]);

  const sous = epoqueDeLAnnee(epoques, valeur);
  const compteur = defile ?? roule ?? valeur;
  const texteDe = (a) => (hors && a > fin ? '∅' : String(a));
  // À l'entrée d'une salle, tant qu'on n'a pas touché la bande : ses années, pas une seule.
  const plage = entree && valeur === calee ? entree.plage : null;
  const lecture = entree && valeur === calee
    ? (plage ? (plage[0] === plage[1] ? String(plage[0]) : `${plage[0]}–${plage[1]}`) : '∅')
    : texteDe(compteur);
  const toute = Boolean(entree) && valeur === calee;
  const dernierCran = crans.length - 1;
  const place = (rang) => Math.min(100, Math.max(0, (rang / dernierCran) * 100));
  const pour = (annee) => place(rangDe(crans, annee));

  // L'année sur laquelle le cadran est arrêté : son titre et ses œuvres.
  const sansDate = Boolean(hors) && valeur > fin;
  const duMoment = sansDate ? oeuvres.filter((o) => o.annee == null) : oeuvres.filter((o) => o.annee === valeur);
  const titreDe = (annee, liste) => annees.find((a) => a.annee === annee)?.titre
    ?? (liste.length === 1 ? liste[0].titre : '');
  const titreAnnee = sansDate ? 'Les rêves sans date' : titreDe(valeur, duMoment);
  const compte = `${duMoment.length} œuvre${duMoment.length > 1 ? 's' : ''}`;
  // L'ancre de la frise : les années d'avant la première époque datée en années sont groupées.
  const ancre = sansDate ? 'jamais' : String(valeur);

  function valider(annee, parEpoque = false) {
    derniere.current = annee;
    setValeur(annee);
    regler(epoqueDeLAnnee(epoques, annee), annee, parEpoque);
  }

  const rangEpoque = epoques.indexOf(epoqueDeLAnnee(epoques, valeur));
  function sauter(sens) {
    const rang = epoques.indexOf(epoqueDeLAnnee(epoques, derniere.current));
    const cible = epoques[Math.min(epoques.length - 1, Math.max(0, rang + sens))];
    if (cible === epoques[rang]) return null;
    const annee = station(epoques, cible);
    valider(annee, true);
    return { annee, epoque: cible };
  }

  function bouton(sens) {
    const saut = sauter(sens);
    if (!saut) return;
    // L'année, elle, est annoncée avec l'œuvre où la visite arrive.
    setDit(`Époque : ${saut.epoque.nom}`);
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

  // Années écrites sous la bande : la première, puis les débuts de décennie des époques.
  const reperes = crans.filter((a, i) => i === 0 || (a >= 2006 && a <= fin - 3 && (a - 2006) % 10 === 0));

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
        <span className="cadran-resume-nom">{toute ? 'Toute la salle' : courante.nom}</span>
        <span className="cadran-ligne" aria-hidden="true">
          <span style={toute && plage ? { marginLeft: `${pour(plage[0])}%`, width: `${Math.max(1, pour(plage[1]) - pour(plage[0]))}%` } : { width: `${pour(valeur)}%` }} />
        </span>
        <span className="cadran-resume-action" aria-hidden="true"><span className="cadran-resume-mot">{ouvert ? 'Fermer ' : 'Changer d\'époque '}</span>{ouvert ? '▾' : '▴'}</span>
      </button>

      <section id={idPanneau} className="cadran" aria-label="Cadran du temps" hidden={!ouvert}>
        <div className="cadran-tete">
          <p className="cadran-lecture">
            <span className="cadran-resume-annee">{lecture}</span>
            <span className="cadran-resume-nom">{toute ? 'Toute la salle' : sous.nom}</span>
          </p>
          <BoutonFermer onClick={refermer}>
            <span className="visuellement-cache"> le cadran</span>
          </BoutonFermer>
        </div>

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
            {crans.map((a, i) => (
              <span key={a} className={`cadran-trait${a % 5 === 0 ? ' cadran-trait-grand' : ''}`} style={{ left: `${place(i)}%` }} />
            ))}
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
            aria-valuetext={toute
              ? `Toute la salle, ${plage ? `de ${plage[0]} à ${plage[1]}` : 'sans date'}`
              : sansDate
              ? `${hors.nom}, sans date, ${compte}`
              : `${valeur}, ${sous.nom}. ${titreAnnee ? `${titreAnnee}, ` : ''}${compte}`}
            onChange={changer}
            onKeyDown={touche}
            onPointerDown={saisir}
          />
        </div>

        <div className="cadran-sauts">
          <button type="button" aria-disabled={rangEpoque === 0} onClick={() => bouton(-1)}>
            <span aria-hidden="true">← </span>Époque précédente
          </button>
          <button type="button" aria-disabled={rangEpoque === epoques.length - 1} onClick={() => bouton(1)}>
            Époque suivante<span aria-hidden="true"> →</span>
          </button>
        </div>

        <div className="cadran-avis" role="status">{avis}</div>

        <div className="cadran-annee" hidden={Boolean(avis)}>
          {toute ? (
            <p><span>{plage ? `Les œuvres de cette salle vont de ${plage[0]} à ${plage[1]}.` : 'Les œuvres de cette salle sont sans date.'}</span></p>
          ) : duMoment.length > 0 ? (
            <>
              <p>{titreAnnee} <span>{titreAnnee ? '· ' : ''}{compte}</span></p>
              <Link to={`/frise#annee-${ancre}`}>Voir ses œuvres <span aria-hidden="true">→</span></Link>
            </>
          ) : (
            <p><span>Aucune œuvre en {valeur}.</span></p>
          )}
        </div>
        <p className="visuellement-cache" role="status">{dit}</p>
      </section>
    </div>
  );
}
