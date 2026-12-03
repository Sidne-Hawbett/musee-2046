import { useEffect, useState } from 'react';
import { appeler, ErreurAdmin, lireFichier } from './api.js';
import { Bilan, Champ, Texte, useEnvoi } from './formulaire.jsx';
import { useAdmin } from './contexte.js';

const POIDS_MAX = 3 * 1024 * 1024;

// La photo d'une œuvre, d'une salle ou d'une époque, avec ses crédits.
export default function FormulairePhoto({ genre, element, altParDefaut = '', onEnregistre }) {
  const { auDeconnecte, actualiser, version } = useAdmin();
  const image = element.image;
  const [credits, setCredits] = useState({
    alt: image?.alt ?? altParDefaut, credit: image?.credit ?? '', licence: image?.licence ?? '', source: image?.source ?? '',
  });
  const [fichier, setFichier] = useState(null);
  const [apercu, setApercu] = useState(null);
  const [tour, setTour] = useState(0); // vide le choix de fichier après l'envoi
  const envoi = useEnvoi(auDeconnecte);
  const champ = (nom) => ({ valeur: credits[nom], erreur: envoi.champs[nom], onValeur: (v) => setCredits((c) => ({ ...c, [nom]: v })) });

  // La fiche et la photo partagent le texte de remplacement : modifié d'un côté, il suit ici.
  const altConnu = image?.alt ?? altParDefaut;
  useEffect(() => setCredits((c) => ({ ...c, alt: altConnu })), [altConnu]);

  useEffect(() => {
    if (!fichier) {
      setApercu(null);
      return undefined;
    }
    const url = URL.createObjectURL(fichier);
    setApercu(url);
    return () => URL.revokeObjectURL(url);
  }, [fichier]);

  const nom = image?.fichier || `${element.id}.jpg`;
  const actuelle = image || element.photo ? `/images/${genre}/${encodeURIComponent(nom)}?v=${version}` : null;

  async function envoyer(e) {
    e.preventDefault();
    const fait = await envoi.envoyer(async () => {
      if (fichier && fichier.size > POIDS_MAX) {
        throw new ErreurAdmin('Photo trop lourde.', 413, { fichier: 'Photo trop lourde : 3 Mo au maximum.' });
      }
      const contenu = fichier ? await lireFichier(fichier) : undefined;
      const nouvelle = await appeler(`/photos/${genre}/${element.id}`, 'PUT', { ...credits, contenu });
      await actualiser();
      return nouvelle;
    }, fichier ? 'Photo enregistrée.' : 'Crédits enregistrés.');
    if (!fait) return;
    setFichier(null);
    setTour((t) => t + 1);
    onEnregistre?.(fait.resultat);
  }

  return (
    <form ref={envoi.formulaire} className="admin-formulaire admin-photo" onSubmit={envoyer} noValidate aria-label="Photo">
      <h2>Photo</h2>
      <figure className="admin-apercu">
        {apercu || actuelle
          ? <img src={apercu ?? actuelle} alt={apercu ? 'Aperçu de la photo choisie' : credits.alt} />
          : <p className="discret">Pas encore de photo.</p>}
        {apercu && <figcaption className="discret">Aperçu, pas encore envoyée.</figcaption>}
      </figure>
      <Champ libelle={actuelle ? 'Remplacer la photo' : 'Photo'} erreur={envoi.champs.fichier} aide="JPEG, PNG ou WebP, 3 Mo au maximum.">
        {(a) => <input key={tour} type="file" accept="image/jpeg,image/png,image/webp" {...a} onChange={(e) => setFichier(e.target.files[0] ?? null)} />}
      </Champ>
      <Texte libelle="Texte de remplacement de la photo" lignes={3} {...champ('alt')} />
      <Texte libelle="Crédit (auteur)" {...champ('credit')} />
      <Texte libelle="Licence" aide="Photos libres seulement : domaine public, CC BY, CC BY-SA…" {...champ('licence')} />
      <Texte libelle="Source de la photo (adresse https)" inputMode="url" {...champ('source')} />
      <Bilan envoi={envoi} />
      <button type="submit" className="bouton" disabled={envoi.enCours}>Enregistrer la photo</button>
    </form>
  );
}
