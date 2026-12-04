import { useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMusee } from '../stores/musee.js';
import { useProgression } from '../stores/memoire.js';
import { useVisite } from '../stores/interets.js';
import { useTitre } from '../hooks/useTitre.js';
import GalerieGuidee from '../components/visite/GalerieGuidee.jsx';
import Icone from '../components/Icone.jsx';

// Visite guidée : /visite-guidee (étape 1 par défaut) et /visite-guidee/:etape dans la galerie sombre.
export default function VisiteGuidee() {
  const { etape } = useParams();
  const etat = useMusee((s) => s.etat);
  // Visite composée selon les centres d'intérêt (F15), sinon visite standard.
  const etapes = useVisite();
  const naviguer = useNavigate();

  const numero = !etape ? 1 : /^\d+$/.test(etape) ? Number(etape) : 0;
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
    return (
      <div className="vg-ecran">
        <div className="vg-ecran-carte">
          <p className="vg-ecran-surtitre">VISITE GUIDÉE</p>
          <p role="status">Le guide Archi arrive…</p>
        </div>
      </div>
    );
  }

  if (terminee) return <Fin />;

  if (!courante) {
    return (
      <div className="vg-ecran">
        <div className="vg-ecran-carte">
          <p className="vg-ecran-surtitre">VISITE GUIDÉE</p>
          <h1>Étape introuvable</h1>
          <p className="chapeau">Cette étape ne figure pas dans le parcours guidé.</p>
          <div className="actions">
            <Link to="/visite-guidee" className="bouton bouton-principal">Revenir au début de la visite</Link>
            <Link to="/" className="bouton">Retour à l'accueil</Link>
          </div>
        </div>
        <Link to="/" className="vg-fermer ecran-fermer" aria-label="Quitter la visite guidée">
          <Icone nom="fermer" taille={24} />
        </Link>
      </div>
    );
  }

  return (
    <GalerieGuidee
      etapes={etapes}
      numero={numero}
      onAller={aller}
      onPrecedent={numero > 1 ? precedent : null}
      onSuivant={suivant}
    />
  );
}

function Fin() {
  const { nombre, total, pourcentage } = useProgression();
  return (
    <div className="vg-ecran">
      <div className="vg-ecran-carte">
        <p className="vg-ecran-surtitre">VISITE GUIDÉE TERMINÉE</p>
        <h1>Visite terminée !</h1>
        <p className="chapeau">
          Vous avez restauré {nombre} souvenirs sur {total} ({pourcentage} %).
        </p>
        <div className="actions">
          <Link to="/quiz" className="bouton bouton-principal">Faire le quiz de sortie</Link>
          <Link to="/frise" className="bouton">Explorer la collection</Link>
          <Link to="/coup-de-coeur" className="bouton">Voter pour mon œuvre préférée</Link>
          <Link to="/visite-guidee/1" className="bouton">Recommencer la visite</Link>
        </div>
      </div>
      <Link to="/" className="vg-fermer ecran-fermer" aria-label="Quitter la visite guidée">
        <Icone nom="fermer" taille={24} />
      </Link>
    </div>
  );
}
