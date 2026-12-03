import { useState } from 'react';
import { useTitre } from '../hooks/useTitre.js';
import { appeler } from './api.js';
import { Bilan, ChampSecret, Texte, useEnvoi } from './formulaire.jsx';

export default function Connexion({ onConnecte, expiree }) {
  useTitre('Espace admin : connexion');
  const [identifiant, setIdentifiant] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const envoi = useEnvoi();

  async function envoyer(e) {
    e.preventDefault();
    const fait = await envoi.envoyer(() => appeler('/connexion', 'POST', { identifiant, motDePasse }), '');
    if (fait) onConnecte(fait.resultat.identifiant);
    else setMotDePasse('');
  }

  return (
    <div className="conteneur page etroit admin">
      <h1>Espace admin</h1>
      <p>Réservé à la personne propriétaire du musée. La visite ne demande aucun compte.</p>
      {expiree && <p role="status">Votre session s'est terminée : reconnectez-vous.</p>}
      <form ref={envoi.formulaire} className="admin-formulaire" onSubmit={envoyer} noValidate>
        <Texte libelle="Identifiant" name="identifiant" autoComplete="username" autoCapitalize="none" spellCheck={false} required valeur={identifiant} onValeur={setIdentifiant} />
        <ChampSecret libelle="Mot de passe" name="motDePasse" autoComplete="current-password" required valeur={motDePasse} onValeur={setMotDePasse} />
        <Bilan envoi={envoi} />
        <button type="submit" className="bouton bouton-principal" disabled={envoi.enCours}>Se connecter</button>
      </form>
    </div>
  );
}
