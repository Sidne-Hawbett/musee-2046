import { useCallback, useEffect, useRef } from 'react';
import { dansEpoque, useEpoque } from '../stores/epoque.js';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { oeuvresDeSalle, trouverOeuvre, trouverSalle, useMusee } from '../stores/musee.js';
import { prioritaires, useInterets } from '../stores/interets.js';
import { useTitre } from '../hooks/useTitre.js';
import VisiteImmersive from '../components/visite/VisiteImmersive.jsx';
import EcranVisite from '../components/visite/EcranVisite.jsx';

const chemin = (salle, oeuvre) => `/visite/${salle}${oeuvre ? `/${oeuvre}` : ''}`;

// Première œuvre de l'époque réglée sur le cadran (rien tant qu'on ne l'a pas touché).
function premiereOeuvre(oeuvres) {
  const { choisie, id } = useEpoque.getState();
  const epoque = choisie && useMusee.getState().epoques.find((e) => e.id === id);
  return epoque ? oeuvres.find((o) => dansEpoque(o, epoque)) : undefined;
}

// Visite libre : /visite/:salle?/:oeuvre?
export default function Visite() {
  const { salle: idSalle, oeuvre: idOeuvre } = useParams();
  const etat = useMusee((s) => s.etat);
  const salles = useMusee((s) => s.salles);
  const oeuvres = useMusee((s) => s.oeuvres);
  const choisies = useInterets((s) => s.salles);
  const naviguer = useNavigate();

  const salle = trouverSalle(salles, idSalle);
  const liste = salle ? oeuvresDeSalle(oeuvres, salle.id) : [];
  const position = liste.findIndex((o) => o.id === idOeuvre);
  const index = position + 1;

  useTitre(position >= 0 ? `${liste[position].titre} : visite` : salle ? `Visite : salle ${salle.nom}` : 'Visite immersive');

  // L'URL suit la visite (partageable) sans empiler l'historique.
  const aller = useCallback((s, o) => naviguer(chemin(s, o), { replace: true }), [naviguer]);

  // Aux extrémités d'une salle, on passe à la salle voisine.
  const rang = salles.indexOf(salle);
  const suivant = useCallback(() => {
    if (index < liste.length) return aller(salle.id, liste[index].id);
    return aller(salles[(rang + 1) % salles.length].id);
  }, [aller, index, liste, salle, salles, rang]);
  const precedent = useCallback(() => {
    if (index > 1) return aller(salle.id, liste[index - 2].id);
    if (index === 1) return aller(salle.id);
    const avant = salles[(rang + salles.length - 1) % salles.length];
    return aller(avant.id, oeuvresDeSalle(oeuvres, avant.id).at(-1)?.id);
  }, [aller, index, liste, salle, salles, rang, oeuvres]);

  // Hors de la galerie (salle introuvable…), changer d'époque sur le cadran y ramène, à sa
  // première œuvre. Dans la galerie, VisiteImmersive cherche dans la salle.
  const version = useEpoque((s) => s.version);
  const versionVue = useRef(version);
  useEffect(() => {
    if (versionVue.current === version) return;
    versionVue.current = version;
    if (salle) return;
    const premiere = premiereOeuvre(oeuvres);
    if (premiere) aller(premiere.salle, premiere.id);
  }, [version, oeuvres, aller, salle]);

  if (etat !== 'pret') return <EcranVisite><p role="status">Ouverture de la galerie…</p></EcranVisite>;

  if (!idSalle) {
    const premiere = premiereOeuvre(oeuvres);
    const cible = premiere ? chemin(premiere.salle, premiere.id) : chemin(prioritaires(salles, choisies)[0].id);
    return <Navigate to={cible} replace />;
  }

  if (!salle) {
    return (
      <EcranVisite>
        <h1>Salle introuvable</h1>
        <p>Cette salle n'existe pas.</p>
        <p className="actions"><Link className="bouton bouton-principal" to="/salles">Retour au plan du musée</Link></p>
      </EcranVisite>
    );
  }

  if (idOeuvre && position < 0) {
    const ailleurs = trouverOeuvre(oeuvres, idOeuvre);
    return <Navigate to={ailleurs ? chemin(ailleurs.salle, ailleurs.id) : chemin(salle.id)} replace />;
  }

  return (
    <VisiteImmersive
      salle={salle}
      oeuvres={liste}
      index={index}
      surtitreBarre={`${index} / ${liste.length}`}
      onPrecedent={precedent}
      onSuivant={suivant}
      onChoisir={(i) => aller(salle.id, liste[i - 1]?.id)}
    />
  );
}
