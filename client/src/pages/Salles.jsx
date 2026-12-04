import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { oeuvresDeSalle, useMusee } from '../stores/musee.js';
import { useMemoire } from '../stores/memoire.js';
import { prioritaires, useInterets } from '../stores/interets.js';
import { useTitre } from '../hooks/useTitre.js';
import { useDecor } from '../utils/photo.js';
import Icone from '../components/Icone.jsx';
import { Absente } from '../components/Planche.jsx';
import '../styles/salle-spatiale.css';

function IconeAction({ nom }) {
  const traces = {
    visite: 'M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z',
    coeur: 'M12 20.5s-7-4.5-9-9a5.2 5.2 0 019-4.7A5.2 5.2 0 0121 11.5c-2 4.5-9 9-9 9z',
    frise: 'M4 12h16M8 8v8M12 6v12M16 9v6',
    recherche: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4',
  };
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={traces[nom]} />
    </svg>
  );
}

function CarteSalleArriere({ salle, numero, pos, onSelect }) {
  const decor = useDecor(salle);
  return (
    <button
      type="button"
      className={`ss-carte-arriere ${pos}`}
      onClick={() => onSelect(salle.id)}
      aria-label={`Afficher la salle ${salle.nom}`}
    >
      {decor ? (
        <span
          className="planche"
          style={{ display: 'block', background: `url("${decor}") center / cover no-repeat` }}
          aria-hidden="true"
        />
      ) : (
        <span className="tuile-vide" style={{ '--teinte': salle.couleur, height: '100%' }}>
          <Absente marque={numero} />
        </span>
      )}
    </button>
  );
}

export default function Salles() {
  useTitre('Les salles');
  const etat = useMusee((s) => s.etat);
  const salles = useMusee((s) => s.salles);
  const oeuvres = useMusee((s) => s.oeuvres);
  const visitees = useMemoire((s) => s.visitees);
  const choisies = useInterets((s) => s.salles);
  const [selectionId, setSelectionId] = useState(null);
  const [decalageGlisse, setDecalageGlisse] = useState(0);
  const [enGlisse, setEnGlisse] = useState(false);
  const glisseDepart = useRef(null);
  const aGlisse = useRef(false);
  const roueVerrou = useRef(0);

  const sallesTriees = useMemo(() => prioritaires(salles, choisies), [salles, choisies]);

  const indexActif = useMemo(() => {
    if (!sallesTriees.length) return 0;
    const trouve = sallesTriees.findIndex((s) => s.id === selectionId);
    return trouve >= 0 ? trouve : 0;
  }, [sallesTriees, selectionId]);

  const salleActive = sallesTriees[indexActif] ?? null;
  const decorActif = useDecor(salleActive);
  const total = sallesTriees.length;

  useEffect(() => {
    if (total < 2) return undefined;
    function surTouche(e) {
      if (e.target.closest?.('input, textarea, select')) return;
      if (e.key === 'ArrowLeft') {
        setSelectionId(sallesTriees[(indexActif - 1 + total) % total].id);
      } else if (e.key === 'ArrowRight') {
        setSelectionId(sallesTriees[(indexActif + 1) % total].id);
      }
    }
    window.addEventListener('keydown', surTouche);
    return () => window.removeEventListener('keydown', surTouche);
  }, [indexActif, total, sallesTriees]);

  useEffect(() => {
    if (!enGlisse) return undefined;
    function surBouge(e) {
      if (glisseDepart.current == null) return;
      const dx = e.clientX - glisseDepart.current;
      if (Math.abs(dx) > 8) aGlisse.current = true;
      setDecalageGlisse(Math.max(-160, Math.min(160, dx)));
    }
    function surHaut(e) {
      if (glisseDepart.current == null) return;
      const dx = e.clientX - glisseDepart.current;
      glisseDepart.current = null;
      setEnGlisse(false);
      setDecalageGlisse(0);
      if (Math.abs(dx) > 35 && total >= 2) {
        aGlisse.current = true;
        setSelectionId(sallesTriees[(indexActif + (dx < 0 ? 1 : -1) + total) % total].id);
      }
    }
    window.addEventListener('pointermove', surBouge);
    window.addEventListener('pointerup', surHaut);
    window.addEventListener('pointercancel', surHaut);
    return () => {
      window.removeEventListener('pointermove', surBouge);
      window.removeEventListener('pointerup', surHaut);
      window.removeEventListener('pointercancel', surHaut);
    };
  }, [enGlisse, indexActif, total, sallesTriees]);

  if (etat !== 'pret' || !salleActive) {
    return (
      <div className="salle-spatiale-ecrin">
        <div className="conteneur page">
          <p className="etat-chargement" role="status">Chargement des salles…</p>
        </div>
      </div>
    );
  }

  const decalage = (d) => (total > 1 ? sallesTriees[(indexActif + d + total) % total] : null);
  const arrieres = total >= 5
    ? [
      { salle: decalage(-2), pos: 'pos-g2' },
      { salle: decalage(-1), pos: 'pos-g1' },
      { salle: decalage(1), pos: 'pos-d1' },
      { salle: decalage(2), pos: 'pos-d2' },
    ]
    : total >= 3
      ? [
        { salle: decalage(-1), pos: 'pos-g1' },
        { salle: decalage(1), pos: 'pos-d1' },
      ]
      : [];

  const listeOeuvres = oeuvresDeSalle(oeuvres, salleActive.id);
  const restaurees = listeOeuvres.filter((o) => visitees.has(o.id)).length;

  function tourner(delta) {
    if (total < 2) return;
    setSelectionId(sallesTriees[(indexActif + delta + total) % total].id);
  }

  function surSourisBas(e) {
    if (e.button !== 0 || total < 2) return;
    glisseDepart.current = e.clientX;
    aGlisse.current = false;
    setEnGlisse(true);
  }

  function surRoue(e) {
    if (total < 2 || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 25) return;
    const maintenant = Date.now();
    if (maintenant - roueVerrou.current < 320) return;
    roueVerrou.current = maintenant;
    tourner(e.deltaX > 0 ? 1 : -1);
  }

  function bloquerSiGlisse(e) {
    if (aGlisse.current) {
      e.preventDefault();
      e.stopPropagation();
      aGlisse.current = false;
    }
  }

  return (
    <div className="salle-spatiale-ecrin">
      <section className="ss-scene" aria-label="Les salles du musée">
        {decorActif ? (
          <div className="ss-fond" style={{ backgroundImage: `url("${decorActif}")` }} aria-hidden="true" />
        ) : (
          <div className="ss-fond" style={{ backgroundColor: salleActive.couleur }} aria-hidden="true" />
        )}
        <div className="ss-fond-voile" aria-hidden="true" />

        <div className="ss-plateau">
          {/* Barre verticale gauche (3 icônes) */}
          <nav className="ss-barre-gauche" aria-label="Raccourcis du musée">
            <Link to={`/visite/${salleActive.id}`} aria-label="Visite immersive 3D" title="Visite immersive 3D">
              <IconeAction nom="visite" />
            </Link>
            <Link to="/coup-de-coeur" aria-label="Coup de cœur du public" title="Coup de cœur du public">
              <IconeAction nom="coeur" />
            </Link>
            <Link to="/frise" aria-label="La frise 2006–2046" title="La frise 2006–2046">
              <IconeAction nom="frise" />
            </Link>
          </nav>

          {/* Éventail de cartes VisionOS pour les salles */}
          <div
            className={`ss-eventail${decalageGlisse !== 0 ? ' est-glisse' : ''}`}
            onPointerDown={surSourisBas}
            onWheel={surRoue}
            onClickCapture={bloquerSiGlisse}
            onDragStart={(e) => e.preventDefault()}
          >
            {arrieres.map(({ salle, pos }) => (
              <CarteSalleArriere
                key={`${pos}-${salle.id}`}
                salle={salle}
                numero={salles.indexOf(salle) + 1}
                pos={pos}
                onSelect={setSelectionId}
              />
            ))}

            <article
              key={salleActive.id}
              className="ss-carte-centrale"
              style={decalageGlisse ? {
                transform: `translateX(${decalageGlisse}px) rotate(${decalageGlisse * 0.025}deg)`,
                transition: 'none',
              } : undefined}
            >
              <div className="ss-carte-fond-photo" aria-hidden="true">
                {decorActif ? (
                  <span
                    className="planche"
                    style={{ display: 'block', background: `url("${decorActif}") center / cover no-repeat` }}
                  />
                ) : (
                  <span className="tuile-vide" style={{ '--teinte': salleActive.couleur, height: '100%' }}>
                    <Absente marque={salles.indexOf(salleActive) + 1} />
                  </span>
                )}
              </div>
              <div className="ss-carte-fond-voile" aria-hidden="true" />

              <div className="ss-carte-controles">
                <Link to="/" className="ss-rond-btn" aria-label="Retour à l'accueil">
                  <Icone nom="gauche" taille={15} />
                </Link>
                <Link to={`/visite/${salleActive.id}`} className="ss-pilule-expand">
                  <Icone nom="pleinEcran" taille={13} />
                  <span>Agrandir</span>
                </Link>
                <Link to={`/salles/${salleActive.id}`} className="ss-rond-btn" aria-label="Voir les œuvres de la salle">
                  •••
                </Link>
              </div>

              <div className="ss-carte-corps">
                <div className="ss-carte-ligne-titre">
                  <h1 className="ss-carte-titre">
                    <Link to={`/salles/${salleActive.id}`}>{salleActive.nom}</Link>
                  </h1>
                  <span className="ss-carte-annee">{salleActive.nombreOeuvres} œuvres</span>
                </div>

                <p className="ss-carte-texte">{salleActive.description}</p>

                <div className="ss-carte-meta">
                  <span>
                    {restaurees}/{listeOeuvres.length} restaurée{listeOeuvres.length > 1 ? 's' : ''}
                    {choisies.includes(salleActive.id) ? ' · Pour vous' : ''}
                  </span>
                  <Link to={`/salles/${salleActive.id}`}>Entrer dans la salle →</Link>
                </div>
              </div>
            </article>
          </div>
        </div>

        {/* Pilule inférieure : navigation entre les salles */}
        <div className="ss-bas">
          <div className="ss-dock-salle">
            <button
              type="button"
              className="ss-dock-btn"
              onClick={() => tourner(-1)}
              aria-label="Salle précédente"
              disabled={total < 2}
            >
              <Icone nom="gauche" taille={15} />
            </button>

            <span className="ss-dock-avatar" aria-hidden="true">{salleActive.emoji}</span>

            <div className="ss-dock-info">
              <strong>{salleActive.nom}</strong>
              <span>{salleActive.sousTitre} · {indexActif + 1}/{total}</span>
            </div>

            <Link to="/recherche" className="ss-dock-btn" aria-label="Rechercher" title="Recherche">
              <IconeAction nom="recherche" />
            </Link>

            <button
              type="button"
              className="ss-dock-btn"
              onClick={() => tourner(1)}
              aria-label="Salle suivante"
              disabled={total < 2}
            >
              <Icone nom="droite" taille={15} />
            </button>
          </div>

          <div className="ss-barre-fenetre" aria-hidden="true">
            <span className="ss-barre-point" />
            <span className="ss-barre-trait" />
          </div>
        </div>
      </section>
    </div>
  );
}
