import { useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { oeuvresDeSalle, trouverSalle, useMusee } from '../stores/musee.js';
import { useProgression } from '../stores/memoire.js';
import { useInterets, useNomsInterets, useVisite } from '../stores/interets.js';
import { useTitre } from '../hooks/useTitre.js';
import VisiteImmersive from '../components/visite/VisiteImmersive.jsx';
import EcranVisite from '../components/visite/EcranVisite.jsx';
import LectureAudio from '../components/LectureAudio.jsx';
import Planche from '../components/Planche.jsx';

// Visite guidée : /visite-guidee (présentation), puis /visite-guidee/:etape dans la galerie.
export default function VisiteGuidee() {
  const { etape } = useParams();
  const etat = useMusee((s) => s.etat);
  const oeuvres = useMusee((s) => s.oeuvres);
  const salles = useMusee((s) => s.salles);
  // Visite composée selon les centres d'intérêt (F15), sinon visite standard.
  const etapes = useVisite();
  const naviguer = useNavigate();

  const numero = /^\d+$/.test(etape ?? '') ? Number(etape) : 0;
  const courante = etapes[numero - 1];
  const terminee = etapes.length > 0 && numero === etapes.length + 1;

  useTitre(
    courante ? `Visite guidée, étape ${numero} : ${courante.titre}`
      : terminee ? 'Fin de la visite guidée'
        : 'Visite guidée',
  );

  const aller = useCallback((n) => naviguer(`/visite-guidee/${n}`, { replace: true }), [naviguer]);
  const precedent = useCallback(() => aller(numero - 1), [aller, numero]);
  const suivant = useCallback(() => aller(numero + 1), [aller, numero]);

  if (etat !== 'pret') {
    return etape
      ? <EcranVisite><p role="status">Le guide arrive…</p></EcranVisite>
      : <p className="etat-chargement" role="status">Le guide arrive…</p>;
  }

  if (!etape) return <Presentation etapes={etapes} />;

  if (terminee) return <Fin />;

  if (!courante) {
    return (
      <EcranVisite>
        <h1>Étape introuvable</h1>
        <p><Link to="/visite-guidee">Revenir au début de la visite</Link></p>
      </EcranVisite>
    );
  }

  const salle = trouverSalle(salles, courante.salle);
  const liste = oeuvresDeSalle(oeuvres, salle.id);
  const etapeDe = (position) => etapes.findIndex((e) => e.id === liste[position - 1]?.id) + 1;

  return (
    <VisiteImmersive
      salle={salle}
      oeuvres={liste}
      index={liste.findIndex((o) => o.id === courante.id) + 1}
      surtitreBarre={`Étape ${numero} / ${etapes.length}`}
      commentaire={courante.guide}
      onPrecedent={numero > 1 ? precedent : null}
      onSuivant={suivant}
      libelleSuivant={numero === etapes.length ? 'Terminer la visite' : 'Suivant'}
      interactive={(i) => etapeDe(i) > 0}
      onChoisir={(i) => etapeDe(i) > 0 && aller(etapeDe(i))}
    />
  );
}

function Presentation({ etapes }) {
  const recit = useMusee((s) => s.recit);
  const salles = useMusee((s) => s.salles);
  const interesse = useInterets((s) => s.salles.length > 0);
  const noms = useNomsInterets();

  return (
    <div className="conteneur page">
      <div className="grille-12 guide-intro">
        <div className="guide-texte">
          <p className="surtitre">Visite guidée</p>
          <h1>Je suis Archi, votre guide virtuel</h1>
          <p className="chapeau">
            Je vous emmène à travers {etapes.length} œuvres choisies, de 2006 à 2046, avec un
            petit commentaire pour chacune. Utilisez les boutons « Suivant » et « Précédent »,
            ou les flèches du clavier.
          </p>
          {interesse && (
            <p>
              <strong>★ Visite composée pour vous : {noms.join(', ')}.</strong>{' '}
              <Link to="/#interets">Modifier mes centres d'intérêt</Link>
            </p>
          )}
          <p>Durée : environ 10 minutes. Chaque œuvre visitée restaure un souvenir.</p>
          <p className="actions">
            <Link to="/visite-guidee/1" className="bouton bouton-principal">Commencer la visite</Link>
            <Link to="/visite" className="bouton">Visiter librement</Link>
          </p>
        </div>
        {recit.intro.length > 0 && (
          <aside className="guide-voyageur" aria-labelledby="titre-voyageur">
            <h2 id="titre-voyageur" className="surtitre">Le Voyageur raconte</h2>
            <blockquote className="citation citation-petite">
              {recit.intro.map((p) => <p key={p}>{p}</p>)}
            </blockquote>
            <LectureAudio segments={recit.intro} libelle="Écouter le Voyageur" />
          </aside>
        )}
      </div>

      <section className="section" aria-labelledby="titre-selection">
        <div className="section-titre">
          <h2 id="titre-selection">Les {etapes.length} étapes</h2>
        </div>
        <ol className="etapes">
          {etapes.map((o, i) => {
            const salle = trouverSalle(salles, o.salle);
            return (
              <li key={o.id} style={{ '--salle': salle?.couleur }}>
                <span className="etapes-vignette"><Planche oeuvre={o} couleur={salle?.couleur} decorative /></span>
                <span className="etapes-numero">{String(i + 1).padStart(2, '0')}</span>
                <span>
                  <span className="surtitre surtitre-salle">{salle?.nom}</span>
                  <Link to={`/visite-guidee/${i + 1}`}>{o.titre}</Link>
                </span>
                <span className="cartel-annee">{o.annee ?? 'Jamais'}</span>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

function Fin() {
  const { nombre, total, pourcentage } = useProgression();
  return (
    <EcranVisite>
      <p className="surtitre">Visite guidée</p>
      <h1>Visite terminée !</h1>
      <p className="chapeau">
        Vous avez restauré {nombre} souvenirs sur {total} ({pourcentage} %).
      </p>
      <p>Que voulez-vous faire maintenant ?</p>
      <div className="actions">
        <Link to="/quiz" className="bouton bouton-principal">Faire le quiz de sortie</Link>
        <Link to="/frise" className="bouton">Explorer la collection librement</Link>
        <Link to="/coup-de-coeur" className="bouton">Voter pour mon œuvre préférée</Link>
      </div>
    </EcranVisite>
  );
}
