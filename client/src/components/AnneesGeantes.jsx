import { useEpoqueCourante } from '../stores/epoque.js';
import { anneesGeantesActives, useReglages } from '../stores/reglages.js';

// Les millésimes de l'époque, en très grand, sur la grande photo de l'accueil. Décoratif.
export default function AnneesGeantes() {
  const epoque = useEpoqueCourante();
  const actif = useReglages(anneesGeantesActives);
  if (!actif || !epoque) return null;
  return (
    <p className="annees-geantes" aria-hidden="true">
      {epoque.debut == null ? '∅' : `${epoque.debut}–${epoque.fin}`}
    </p>
  );
}
