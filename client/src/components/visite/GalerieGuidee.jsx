import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { anneeTexte, oeuvresDeSalle, trouverSalle, useMusee } from '../../stores/musee.js';
import { useMemoire } from '../../stores/memoire.js';
import { effacementActif, useReglages } from '../../stores/reglages.js';
import { useInterface } from '../../stores/interface.js';
import { useInterets, useNomsInterets } from '../../stores/interets.js';
import { quitterVisite, regarder } from '../../stores/epoque.js';
import { useParole, paroleDisponible } from '../../hooks/useParole.js';
import { segmentsOeuvre } from '../../utils/lecture.js';
import { altSansPhoto, useFond, usePhoto } from '../../utils/photo.js';
import Icone from '../Icone.jsx';
import Logo from '../Logo.jsx';
import { Absente } from '../Planche.jsx';
import Panneau from '../Panneau.jsx';
import { OeuvreRiche, SalleRiche } from '../ElementRiche.jsx';
import Tiroir from './Tiroir.jsx';

const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

function CarteAccordeon({
  oeuvre, salle, rang, total, active, visitee, effacement, restauree,
  parole, onChoisir, onOuvrirFiche, onOuvrirSalle,
}) {
  const photo = usePhoto(oeuvre);
  const effacee = !visitee && effacement;
  const restauration = active && restauree === oeuvre.id && effacement;
  const numFormate = String(rang).padStart(2, '0');
  const nomCategorie = salle?.nom ?? 'Collection';
  const lienSalle = salle ? `/visite/${salle.id}` : '/visite';

  const classes = [
    'vg-card',
    active && 'vg-card-active',
    effacee && 'vg-card-effacee',
    restauration && 'vg-card-restauration',
  ].filter(Boolean).join(' ');

  return (
    <article
      className={classes}
      style={salle?.couleur ? { '--cat-couleur': salle.couleur } : undefined}
      aria-current={active ? 'step' : undefined}
    >
      {/* Zone cliquable principale : déploie la carte si repliée, ou ouvre la salle correspondante dans /visite */}
      <button
        type="button"
        className="vg-card-hit"
        data-position={rang}
        aria-expanded={active}
        aria-label={`Étape ${rang} sur ${total}, catégorie ${nomCategorie} : ${oeuvre.titre}, ${anneeTexte(oeuvre)}${active ? `. Visiter la salle ${nomCategorie}` : '. Afficher cette carte'}`}
        aria-describedby={`vg-desc-${oeuvre.id}`}
        onClick={() => (active ? onOuvrirSalle(lienSalle) : onChoisir(rang))}
      />

      {/* Image plein cadre de la carte */}
      <div className="vg-card-media" aria-hidden="true">
        {photo ? (
          <img
            src={photo.src}
            alt=""
            style={photo.cadrage ? { objectPosition: photo.cadrage } : undefined}
            loading={rang <= 4 || active ? 'eager' : 'lazy'}
            decoding="async"
            draggable="false"
          />
        ) : (
          <Absente marque={oeuvre.annee ?? numFormate} />
        )}
        <div className="vg-card-scrim" />
      </div>

      {/* Contenu visible lorsque la carte est repliée (catégorie bien lisible) */}
      <div className="vg-card-collapsed" aria-hidden={active}>
        <span className="vg-card-num">{numFormate}</span>
        <span className="vg-card-cat-vertical">
          {salle?.emoji && <span className="vg-card-emoji" aria-hidden="true">{salle.emoji}</span>}
          <span>{nomCategorie}</span>
        </span>
      </div>

      {/* Contenu riche lorsque la carte est ouverte (active) */}
      <div className="vg-card-expanded" aria-hidden={!active}>
        <div className="vg-card-top">
          <Link
            to={lienSalle}
            className="vg-card-cat-badge"
            tabIndex={active ? 0 : -1}
          >
            <span className="vg-card-cat-dot" aria-hidden="true" />
            {nomCategorie}
          </Link>
          <span className="vg-card-annee-pill">
            {anneeTexte(oeuvre)} · {numFormate}/{String(total).padStart(2, '0')}
          </span>
        </div>

        <div className="vg-card-bottom">
          <h2 className="vg-card-titre">{oeuvre.titre}</h2>
          {oeuvre.guide && (
            <p className="vg-card-guide">{oeuvre.guide}</p>
          )}
          <div className="vg-card-actions">
            <button
              type="button"
              className="vg-card-btn"
              aria-haspopup="dialog"
              tabIndex={active ? 0 : -1}
              onClick={onOuvrirFiche}
            >
              <Icone nom="fiche" taille={16} />
              <span>Fiche</span>
            </button>

            {paroleDisponible && (
              <button
                type="button"
                className="vg-card-btn"
                aria-pressed={parole.etat !== 'arret'}
                tabIndex={active ? 0 : -1}
                onClick={parole.etat === 'arret' ? parole.lire : parole.arreter}
              >
                <Icone nom={parole.etat === 'arret' ? 'audio' : 'stop'} taille={16} />
                <span>{parole.etat === 'arret' ? 'Écouter' : 'Arrêter'}</span>
              </button>
            )}

            <Link
              to={lienSalle}
              className="vg-cta-capsule vg-card-cta"
              tabIndex={active ? 0 : -1}
            >
              <span className="vg-cta-pilule">VISITER LA SALLE</span>
              <span className="vg-cta-fleche" aria-hidden="true">
                <Icone nom="droite" taille={15} />
              </span>
            </Link>
          </div>
        </div>
      </div>

      <span id={`vg-desc-${oeuvre.id}`} hidden>{photo?.alt ?? altSansPhoto(oeuvre)}</span>
    </article>
  );
}

export default function GalerieGuidee({ etapes, numero, onAller, onPrecedent, onSuivant }) {
  const salles = useMusee((s) => s.salles);
  const toutesOeuvres = useMusee((s) => s.oeuvres);
  const visitees = useMemoire((s) => s.visitees);
  const facileALire = useReglages((s) => s.r.facileALire);
  const effacement = useReglages(effacementActif);
  const ouvrirReglages = useInterface((s) => s.ouvrirReglages);
  const interesse = useInterets((s) => s.salles.length > 0);
  const nomsInterets = useNomsInterets();
  const naviguer = useNavigate();
  const { pathname } = useLocation();

  const [tiroir, setTiroir] = useState(false);
  const [menu, setMenu] = useState(false);
  const [restauree, setRestauree] = useState(null);
  const accordeonRef = useRef(null);

  const courante = etapes[numero - 1];
  const salle = trouverSalle(salles, courante?.salle) ?? salles[0];
  const fondSalle = useFond(salle);
  const estDerniere = numero === etapes.length;

  // Synchroniser l'ambiance/époque avec l'œuvre active.
  useEffect(() => {
    if (courante) regarder(courante, etapes);
  }, [courante?.id, etapes]);
  useEffect(() => quitterVisite, []);

  // Restaurer le souvenir à l'arrivée sur l'œuvre.
  useEffect(() => {
    if (!courante) return;
    const memoire = useMemoire.getState();
    if (memoire.visitees.has(courante.id)) return;
    setRestauree(courante.id);
    memoire.visiter(courante.id);
  }, [courante]);

  // Fermer le panneau Salles si la route change.
  useEffect(() => setMenu(false), [pathname]);

  // Raccourcis clavier : ← → F.
  useEffect(() => {
    function touche(e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (document.querySelector('dialog[open]')) return;
      if (e.target.closest?.('input, textarea, select')) return;
      if (e.key === 'ArrowRight') onSuivant?.();
      else if (e.key === 'ArrowLeft') onPrecedent?.();
      else if (e.key.toLowerCase() === 'f') setTiroir(true);
      else return;
      e.preventDefault();
    }
    window.addEventListener('keydown', touche);
    return () => window.removeEventListener('keydown', touche);
  }, [onPrecedent, onSuivant]);

  // Synthèse vocale : commentaire d'Archi puis contenu de la fiche.
  const segments = useMemo(() => {
    if (!courante) return [];
    return [
      ...(courante.guide ? [courante.guide] : []),
      ...segmentsOeuvre(courante, { narrateur: false, facileALire }),
    ];
  }, [courante, facileALire]);
  const parole = useParole(segments);

  const annonce = `Visite guidée, étape ${numero} sur ${etapes.length}, catégorie ${salle?.nom ?? ''} : ${courante.titre}, ${anneeTexte(courante)}`;

  return (
    <div className="vg">
      <h1 className="visuellement-cache">Visite guidée par Archi — {salle?.nom}</h1>
      <p className="visuellement-cache" role="status">{annonce}</p>

      {/* Fond sombre atmosphérique et projecteur de galerie */}
      <div className="vg-fond" aria-hidden="true">
        {fondSalle && (
          <div
            className="vg-fond-photo"
            style={{ backgroundImage: `url("${fondSalle}")` }}
          />
        )}
        <div className="vg-fond-voile" />
        <div className="vg-fond-spot" />
      </div>

      {/* Bandeau supérieur */}
      <header className="vg-haut">
        <div className="vg-haut-gauche">
          <Link to="/" className="vg-marque" aria-label="Musée 2046, accueil">
            <Logo taille={28} />
          </Link>
        </div>

        <nav className="vg-haut-nav" aria-label="Navigation de la visite guidée">
          <button
            type="button"
            className="vg-lien-haut"
            aria-haspopup="dialog"
            onClick={() => setMenu(true)}
          >
            Salles
          </button>
          <Link to="/frise" className="vg-lien-haut">
            Collection
          </Link>
          <button
            type="button"
            className="vg-lien-haut"
            aria-haspopup="dialog"
            onClick={ouvrirReglages}
          >
            Réglages
          </button>
          <Link
            to="/"
            className="vg-fermer"
            aria-label="Quitter la visite guidée"
            title="Quitter la visite guidée"
          >
            <Icone nom="fermer" taille={22} />
          </Link>
        </nav>
      </header>

      {/* Corps principal : en-tête éditorial + accordéon des 10 cartes */}
      <div className="vg-stage">
        <div className="vg-intro">
          <div className="vg-intro-gauche">
            <p className="vg-intro-surtitre">
              VISITE GUIDÉE PAR ARCHI · {etapes.length} ÉTAPES
            </p>
            <p className="vg-intro-titre">
              {salle?.nom ?? 'Parcours commenté'}
            </p>
            <p className="vg-intro-sous-titre">
              {salle?.sousTitre ?? `${etapes.length} œuvres commentées, environ 10 minutes.`}
              {interesse && (
                <>
                  {' · '}
                  <span className="vg-intro-interets">
                    Pour vous : {nomsInterets.join(', ')} (<Link to="/salles#interets">Modifier</Link>)
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="vg-intro-commandes">
            <span className="vg-intro-compteur">
              {String(numero).padStart(2, '0')} / {String(etapes.length).padStart(2, '0')}
            </span>
            <nav className="vg-fleches" aria-label="Étapes précédente et suivante">
              <button
                type="button"
                className="vg-rond"
                aria-label="Étape précédente"
                title="Étape précédente (←)"
                aria-disabled={!onPrecedent}
                onClick={() => onPrecedent?.()}
              >
                <Icone nom="gauche" taille={20} />
              </button>
              <button
                type="button"
                className="vg-rond"
                aria-label={estDerniere ? 'Terminer la visite' : 'Étape suivante'}
                title={estDerniere ? 'Terminer la visite (→)' : 'Étape suivante (→)'}
                onClick={() => onSuivant?.()}
              >
                <Icone nom="droite" taille={20} />
              </button>
            </nav>
            {estDerniere && (
              <button type="button" className="vg-terminer" onClick={() => onSuivant?.()}>
                Terminer la visite
              </button>
            )}
          </div>
        </div>

        {/* Accordéon horizontal des 10 cartes catégories */}
        <section
          ref={accordeonRef}
          className="vg-accordeon"
          aria-label={`Les ${etapes.length} étapes de la visite guidée`}
        >
          {etapes.map((o, i) => {
            const rang = i + 1;
            const active = rang === numero;
            return (
              <CarteAccordeon
                key={o.id}
                oeuvre={o}
                salle={trouverSalle(salles, o.salle)}
                rang={rang}
                total={etapes.length}
                active={active}
                visitee={visitees.has(o.id)}
                effacement={effacement}
                restauree={restauree}
                parole={parole}
                onChoisir={onAller}
                onOuvrirFiche={() => setTiroir(true)}
                onOuvrirSalle={(destination) => naviguer(destination)}
              />
            );
          })}
        </section>
      </div>

      {/* Panneau latéral : Étapes de la visite guidée + toutes les salles */}
      <Panneau
        ouvert={menu}
        onFermer={() => setMenu(false)}
        titre="Visite guidée et salles"
        className="panneau-salles vg-panneau"
      >
        <section aria-labelledby="vg-titre-etapes">
          <h3 id="vg-titre-etapes">Les {etapes.length} étapes avec Archi</h3>
          <ol className="liste-riche">
            {etapes.map((o, i) => {
              const rang = i + 1;
              const ici = rang === numero;
              return (
                <li key={o.id}>
                  <OeuvreRiche
                    comme="button"
                    type="button"
                    oeuvre={o}
                    courant={ici}
                    mention={ici ? `Étape ${rang} · En cours` : `Étape ${rang}`}
                    aria-current={ici ? 'step' : undefined}
                    onClick={() => {
                      setMenu(false);
                      onAller(rang);
                    }}
                  />
                </li>
              );
            })}
          </ol>
        </section>

        <section className="panneau-bloc" aria-labelledby="vg-titre-salles">
          <h3 id="vg-titre-salles">Explorer librement par salle</h3>
          <ul className="liste-riche">
            {salles.map((s, i) => {
              const liste = oeuvresDeSalle(toutesOeuvres, s.id);
              const restaurees = liste.filter((o) => visitees.has(o.id)).length;
              const ici = s.id === salle?.id;
              return (
                <li key={s.id}>
                  <SalleRiche
                    comme={Link}
                    to={`/visite/${s.id}`}
                    salle={s}
                    numero={i + 1}
                    meta={`${pluriel(liste.length, 'œuvre')} · ${pluriel(restaurees, 'restaurée')}`}
                    progres={liste.length ? restaurees / liste.length : 0}
                    courant={ici}
                    mention={ici ? 'Salle actuelle' : undefined}
                    onClick={() => setMenu(false)}
                  />
                </li>
              );
            })}
          </ul>
        </section>

        <div className="vg-panneau-liens">
          <Link to="/visite" className="lien-fleche" onClick={() => setMenu(false)}>
            Passer en visite libre <Icone nom="fleche" taille={18} />
          </Link>
          <Link to="/salles#interets" className="lien-fleche" onClick={() => setMenu(false)}>
            Personnaliser mon parcours <Icone nom="fleche" taille={18} />
          </Link>
        </div>
      </Panneau>

      {/* Tiroir Fiche de l'œuvre */}
      <Tiroir
        ouvert={tiroir}
        onFermer={() => setTiroir(false)}
        oeuvre={courante}
        salle={salle}
        commentaire={courante.guide ?? ''}
      />
    </div>
  );
}
