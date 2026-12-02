import { useEpoqueCourante } from '../stores/epoque.js';
import { anneesGeantesActives, useReglages } from '../stores/reglages.js';

// Les millésimes de l'époque, en très grand et très pâle, comme une signalétique peinte au
// mur d'un musée. Purement décoratif. « mur » : version peinte au fond de la galerie.
export default function AnneesGeantes({ mur = false }) {
  const epoque = useEpoqueCourante();
  const actif = useReglages(anneesGeantesActives);
  if (!actif || !epoque) return null;
  return (
    <p className={mur ? 'annees-geantes annees-mur' : 'annees-geantes'} aria-hidden="true">
      {epoque.debut == null ? '∅' : `${epoque.debut}–${epoque.fin}`}
    </p>
  );
}
