import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { anneeTexte, LIBELLES_TYPE, oeuvresDeSalle, useMusee, useSalle } from '../stores/musee.js';
import { useMemoire } from '../stores/memoire.js';
import { useTitre } from '../hooks/useTitre.js';
import { useDecor } from '../utils/photo.js';
import CreditFond from '../components/CreditFond.jsx';
import Icone from '../components/Icone.jsx';
import Planche, { Absente } from '../components/Planche.jsx';
import '../styles/salle-spatiale.css';

function IconeAction({ nom }) {
  const traces = {
    visite: 'M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z',
    coeur: 'M12 20.5s-7-4.5-9-9a5.2 5.2 0 019-4.7A5.2 5.2 0 0121 11.5c-2 4.5-9 9-9 9z',
    liste: 'M4 7h16M4 12h16M4 17h16',
    recherche: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4',
  };
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={traces[nom]} />
    </svg>
  );
}

export default function Salle() {
  const { id } = useParams();
  const etat = useMusee((s) => s.etat);
  const oeuvres = useMusee((s) => s.oeuvres);
  const salle = useSalle(id);
  const decor = useDecor(salle);
  const numero = useMusee((s) => s.salles.indexOf(salle) + 1);
  const visitees = useMemoire((s) => s.visitees);
  const [selectionId, setSelectionId] = useState(null);
  const [decalageEventail, setDecalageEventail] = useState(0);
  const [enGlisseEventail, setEnGlisseEventail] = useState(false);
  const [glisseRail, setGlisseRail] = useState(false);
  const railRef = useRef(null);
  const eventailDepart = useRef(null);
  const eventailAGlisse = useRef(false);
  const roueVerrou = useRef(0);
  const railEtat = useRef(null);
  const railAGlisse = useRef(false);

  useTitre(salle ? `Salle ${salle.nom}` : 'Salle');

  // Uniquement à partir de 2006–2046 (suppression des anciennes années < 2006)
  const oeuvresSalle = useMemo(() => {
    if (!salle) return [];
    return oeuvresDeSalle(oeuvres, salle.id)
      .filter((o) => o.annee == null || (o.annee >= 2006 && o.annee <= 2046))
      .sort((a, b) => (a.annee ?? 9999) - (b.annee ?? 9999));
  }, [oeuvres, salle]);

  const indexActif = useMemo(() => {
    if (!oeuvresSalle.length) return 0;
    const trouve = oeuvresSalle.findIndex((o) => o.id === selectionId);
    return trouve >= 0 ? trouve : 0;
  }, [oeuvresSalle, selectionId]);

  const total = oeuvresSalle.length;

  useEffect(() => {
    if (!enGlisseEventail) return undefined;
    function surBouge(e) {
      if (eventailDepart.current == null) return;
      const dx = e.clientX - eventailDepart.current;
      if (Math.abs(dx) > 8) eventailAGlisse.current = true;
      setDecalageEventail(Math.max(-160, Math.min(160, dx)));
    }
    function surHaut(e) {
      if (eventailDepart.current == null) return;
      const dx = e.clientX - eventailDepart.current;
      eventailDepart.current = null;
      setEnGlisseEventail(false);
      setDecalageEventail(0);
      if (Math.abs(dx) > 35 && total >= 2) {
        eventailAGlisse.current = true;
        setSelectionId(oeuvresSalle[(indexActif + (dx < 0 ? 1 : -1) + total) % total].id);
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
  }, [enGlisseEventail, indexActif, total, oeuvresSalle]);

  if (etat !== 'pret') return <p className="etat-chargement" role="status">Chargement de la salle…</p>;

  if (!salle) {
    return (
      <div className="conteneur page etroit">
        <h1>Salle introuvable</h1>
        <p>Cette salle n'existe pas. <Link to="/salles">Retour aux salles</Link></p>
      </div>
    );
  }

  const oeuvreActive = oeuvresSalle[indexActif] ?? null;
  const decalage = (d) => (total > 1 ? oeuvresSalle[(indexActif + d + total) % total] : null);
  const arrieres = total >= 5
    ? [
      { oeuvre: decalage(-2), pos: 'pos-g2' },
      { oeuvre: decalage(-1), pos: 'pos-g1' },
      { oeuvre: decalage(1), pos: 'pos-d1' },
      { oeuvre: decalage(2), pos: 'pos-d2' },
    ]
    : total >= 3
      ? [
        { oeuvre: decalage(-1), pos: 'pos-g1' },
        { oeuvre: decalage(1), pos: 'pos-d1' },
      ]
      : [];

  function tourner(delta) {
    if (total < 2) return;
    setSelectionId(oeuvresSalle[(indexActif + delta + total) % total].id);
  }

  function surEventailBas(e) {
    if (e.button !== 0 || total < 2) return;
    eventailDepart.current = e.clientX;
    eventailAGlisse.current = false;
    setEnGlisseEventail(true);
  }

  function surEventailRoue(e) {
    if (total < 2 || Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 25) return;
    const maintenant = Date.now();
    if (maintenant - roueVerrou.current < 320) return;
    roueVerrou.current = maintenant;
    tourner(e.deltaX > 0 ? 1 : -1);
  }

  function surRailBas(e) {
    if (e.button !== 0 || !railRef.current) return;
    railEtat.current = { x: e.clientX, scroll: railRef.current.scrollLeft };
    railAGlisse.current = false;
    setGlisseRail(true);
  }

  function surRailBouge(e) {
    if (!railEtat.current || !railRef.current) return;
    const dx = e.clientX - railEtat.current.x;
    if (Math.abs(dx) > 6) railAGlisse.current = true;
    railRef.current.scrollLeft = railEtat.current.scroll - dx;
  }

  function surRailHaut() {
    railEtat.current = null;
    setGlisseRail(false);
  }

  return (
    <div className="salle-spatiale-ecrin">
      <header className="ss-scene">
        {decor ? (
          <div className="ss-fond" style={{ backgroundImage: `url("${decor}")` }} aria-hidden="true" />
        ) : (
          <div className="ss-fond" style={{ backgroundColor: salle.couleur }} aria-hidden="true">
            <Absente marque={numero} />
          </div>
        )}
        <div className="ss-fond-voile" aria-hidden="true" />

        {oeuvreActive && (
          <div className="ss-plateau">
            {/* Barre verticale gauche (3 icônes) */}
            <nav className="ss-barre-gauche" aria-label="Actions rapides de la salle">
              <Link to={`/visite/${salle.id}`} aria-label="Visite immersive 3D" title="Visite immersive 3D">
                <IconeAction nom="visite" />
              </Link>
              <Link to="/coup-de-coeur" aria-label="Coup de cœur du public" title="Coup de cœur du public">
                <IconeAction nom="coeur" />
              </Link>
              <a href="#collection-salle" aria-label="Toutes les œuvres de la salle" title="Toutes les œuvres">
                <IconeAction nom="liste" />
              </a>
            </nav>

            {/* Éventail de cartes VisionOS */}
            <div
              className={`ss-eventail${decalageEventail !== 0 ? ' est-glisse' : ''}`}
              onPointerDown={surEventailBas}
              onWheel={surEventailRoue}
              onClickCapture={(e) => {
                if (eventailAGlisse.current) {
                  e.preventDefault();
                  e.stopPropagation();
                  eventailAGlisse.current = false;
                }
              }}
              onDragStart={(e) => e.preventDefault()}
            >
              {arrieres.map(({ oeuvre, pos }) => (
                <button
                  key={`${pos}-${oeuvre.id}`}
                  type="button"
                  className={`ss-carte-arriere ${pos}`}
                  onClick={() => setSelectionId(oeuvre.id)}
                  aria-label={`Afficher ${oeuvre.titre}`}
                >
                  <Planche
                    oeuvre={oeuvre}
                    couleur={salle.couleur}
                    effacee={!visitees.has(oeuvre.id)}
                    decorative
                  />
                </button>
              ))}

              <article
                key={oeuvreActive.id}
                className="ss-carte-centrale"
                style={decalageEventail ? {
                  transform: `translateX(${decalageEventail}px) rotate(${decalageEventail * 0.025}deg)`,
                  transition: 'none',
                } : undefined}
              >
                <div className="ss-carte-fond-photo" aria-hidden="true">
                  <Planche
                    oeuvre={oeuvreActive}
                    couleur={salle.couleur}
                    effacee={!visitees.has(oeuvreActive.id)}
                    decorative
                  />
                </div>
                <div className="ss-carte-fond-voile" aria-hidden="true" />

                <div className="ss-carte-controles">
                  <Link to="/salles" className="ss-rond-btn" aria-label="Retour aux salles">
                    <Icone nom="gauche" taille={15} />
                  </Link>
                  <Link to={`/visite/${salle.id}/${oeuvreActive.id}`} className="ss-pilule-expand">
                    <Icone nom="pleinEcran" taille={13} />
                    <span>Agrandir</span>
                  </Link>
                  <a href="#collection-salle" className="ss-rond-btn" aria-label="Voir toutes les œuvres">
                    •••
                  </a>
                </div>

                <div className="ss-carte-corps">
                  <div className="ss-carte-ligne-titre">
                    <h1 className="ss-carte-titre">
                      <Link to={`/oeuvres/${oeuvreActive.id}`}>{oeuvreActive.titre}</Link>
                    </h1>
                    <span className="ss-carte-annee">{anneeTexte(oeuvreActive)}</span>
                  </div>

                  <p className="ss-carte-texte">{oeuvreActive.texte}</p>

                  <div className="ss-carte-meta">
                    <span>
                      {LIBELLES_TYPE[oeuvreActive.type] ?? oeuvreActive.type} ·{' '}
                      {visitees.has(oeuvreActive.id) ? 'Restaurée' : 'À restaurer'}
                    </span>
                    <Link to={`/oeuvres/${oeuvreActive.id}`}>Ouvrir l'œuvre →</Link>
                  </div>
                </div>
              </article>
            </div>
          </div>
        )}

        {/* Pilule inférieure : identité de la salle + navigation */}
        <div className="ss-bas">
          <div className="ss-dock-salle">
            <button
              type="button"
              className="ss-dock-btn"
              onClick={() => tourner(-1)}
              aria-label="Œuvre précédente"
              disabled={total < 2}
            >
              <Icone nom="gauche" taille={15} />
            </button>

            <span className="ss-dock-avatar" aria-hidden="true">{salle.emoji}</span>

            <div className="ss-dock-info">
              <strong>{salle.nom}</strong>
              <span>{salle.sousTitre} · {indexActif + 1}/{total}</span>
            </div>

            <Link to="/recherche" className="ss-dock-btn" aria-label="Rechercher une œuvre" title="Recherche">
              <IconeAction nom="recherche" />
            </Link>

            <button
              type="button"
              className="ss-dock-btn"
              onClick={() => tourner(1)}
              aria-label="Œuvre suivante"
              disabled={total < 2}
            >
              <Icone nom="droite" taille={15} />
            </button>
          </div>

          <div className="ss-barre-fenetre" aria-hidden="true">
            <span className="ss-barre-point" />
            <span className="ss-barre-trait" />
          </div>
          <CreditFond salle={salle} />
        </div>
      </header>

      <div id="collection-salle" className="conteneur page ss-collection">
        <div className="ss-collection-tete">
          <div>
            <h2>Toutes les œuvres de la salle (2006–2046)</h2>
            <p>{salle.description}</p>
          </div>
          <div className="ss-collection-nav" role="group" aria-label="Faire défiler les œuvres">
            <button
              type="button"
              className="ss-nav-btn"
              onClick={() => railRef.current?.scrollBy({ left: -360, behavior: 'smooth' })}
              aria-label="Défiler vers la gauche"
            >
              <Icone nom="gauche" taille={18} />
            </button>
            <button
              type="button"
              className="ss-nav-btn"
              onClick={() => railRef.current?.scrollBy({ left: 360, behavior: 'smooth' })}
              aria-label="Défiler vers la droite"
            >
              <Icone nom="droite" taille={18} />
            </button>
          </div>
        </div>

        <ul
          ref={railRef}
          className={`ss-rail${glisseRail ? ' est-glisse' : ''}`}
          onPointerDown={surRailBas}
          onPointerMove={surRailBouge}
          onPointerUp={surRailHaut}
          onPointerLeave={surRailHaut}
          onPointerCancel={surRailHaut}
          onClickCapture={(e) => {
            if (railAGlisse.current) {
              e.preventDefault();
              railAGlisse.current = false;
            }
          }}
          onDragStart={(e) => e.preventDefault()}
        >
          {oeuvresSalle.map((o, idx) => (
            <li key={o.id} style={{ '--rang': idx }}>
              <article className="ss-cadre-oeuvre">
                <div className="ss-cadre-visuel">
                  <span className="ss-cadre-annee">{anneeTexte(o)}</span>
                  <Planche
                    oeuvre={o}
                    couleur={salle.couleur}
                    effacee={!visitees.has(o.id)}
                    decorative
                  />
                </div>
                <h3 className="ss-cadre-titre">
                  <Link to={`/oeuvres/${o.id}`}>{o.titre}</Link>
                </h3>
                <p className="ss-cadre-etat">
                  {LIBELLES_TYPE[o.type] ?? o.type} · {visitees.has(o.id) ? 'Restaurée' : 'À restaurer'}
                </p>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
