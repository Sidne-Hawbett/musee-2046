import { anneesGeantesActives, useReglages } from '../stores/reglages.js';

// Les années couvertes par le musée, en très grand, sur la grande photo de l'accueil. Décoratif.
export default function AnneesGeantes() {
  const actif = useReglages(anneesGeantesActives);
  if (!actif) return null;
  return (
    <p className="annees-geantes" aria-hidden="true">
      2006–2046
    </p>
  );
}
