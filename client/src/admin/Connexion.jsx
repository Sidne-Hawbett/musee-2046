import { useState } from 'react';
import { Link } from 'react-router-dom';
import Symbole from '../components/Symbole.jsx';
import { useTitre } from '../hooks/useTitre.js';
import { useInterface } from '../stores/interface.js';
import { appeler } from './api.js';
import { ChampSecret, Envoyer, Texte, useEnvoi } from './formulaire.jsx';

export default function Connexion({ onConnecte, expiree }) {
  useTitre('Espace admin : connexion');
  const [identifiant, setIdentifiant] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const envoi = useEnvoi();
  const ouvrirReglages = useInterface((s) => s.ouvrirReglages);

  async function envoyer(e) {
    e.preventDefault();
    if (envoi.enCours) return;
    const fait = await envoi.envoyer(() => appeler('/connexion', 'POST', { identifiant, motDePasse }), '');
    if (fait) onConnecte(fait.resultat.identifiant);
    else setMotDePasse('');
  }

  return (
    <main id="contenu" tabIndex={-1} className="admin bo bo-seul">
      <div className="bo-carte bo-connexion">
        <div className="bo-connexion-tete">
          <Symbole taille={56} />
          <p>Musée 2046</p>
          <h1>Espace administrateur</h1>
        </div>
        <p className="admin-aide">Réservé à la personne propriétaire du musée. La visite ne demande aucun compte.</p>
        {expiree && <p role="status">Votre session s'est terminée : reconnectez-vous.</p>}
        <form ref={envoi.formulaire} className="admin-formulaire" onSubmit={envoyer} noValidate>
          <Texte libelle="Identifiant" name="identifiant" autoComplete="username" autoCapitalize="none" spellCheck={false} required valeur={identifiant} onValeur={setIdentifiant} />
          <ChampSecret libelle="Mot de passe" name="motDePasse" autoComplete="current-password" required valeur={motDePasse} onValeur={setMotDePasse} />
          {envoi.message && <p className="admin-erreur" role="alert" tabIndex={-1}>{envoi.message}</p>}
          <Envoyer envoi={envoi} enCours="Connexion…">Se connecter</Envoyer>
        </form>
      </div>
      <p className="bo-connexion-pied">
        <Link to="/">Retour au musée</Link>
        <button type="button" className="lien-bouton" aria-haspopup="dialog" onClick={ouvrirReglages}>Réglages d'affichage</button>
      </p>
    </main>
  );
}
