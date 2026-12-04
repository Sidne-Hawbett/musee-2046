import { useEffect, useState } from 'react';
import { useEreDe } from '../stores/epoque.js';
import { anneeTexte } from '../stores/musee.js';
import { appeler, ErreurAdmin, lireFichier } from './api.js';
import { Barre, Champ, Sommaire, Texte, useEnvoi } from './formulaire.jsx';
import { useFiche } from './coquille.jsx';
import Icone from '../components/Icone.jsx';
import { useAdmin } from './contexte.js';

const POIDS_MAX = 3 * 1024 * 1024;
const FORMATS = ['image/jpeg', 'image/png', 'image/webp'];
// Conseillé : assez de points pour le plus grand affichage, assez léger pour un téléphone.
const CONSEILS = {
  oeuvres: { largeur: 800, hauteur: 600, poids: 400 },
  salles: { largeur: 1600, hauteur: 800, poids: 500 },
  epoques: { largeur: 1600, hauteur: 800, poids: 500 },
};
const NOMS = { fichier: 'Photo', alt: 'Texte de remplacement', credit: 'Crédit', licence: 'Licence', source: 'Source' };

const poidsTexte = (octets) => (octets >= 1024 * 1024
  ? `${(octets / 1024 / 1024).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`
  : `${Math.max(1, Math.round(octets / 1024))} Ko`);

// Poids et dimensions de ce qui est montré : le fichier choisi, sinon la photo en place.
function useMesures(src, fichier) {
  const [mesures, setMesures] = useState({});
  useEffect(() => {
    setMesures({});
    if (!src) return undefined;
    let courant = true;
    const noter = (m) => courant && setMesures((x) => ({ ...x, ...m }));
    const image = new Image();
    image.onload = () => noter({ largeur: image.naturalWidth, hauteur: image.naturalHeight });
    image.onerror = () => noter({ illisible: true });
    image.src = src;
    if (fichier) noter({ poids: fichier.size });
    else fetch(src, { method: 'HEAD' }).then((r) => r.ok && noter({ poids: Number(r.headers.get('content-length')) || undefined })).catch(() => {});
    return () => { courant = false; };
  }, [src]);
  return mesures;
}

function alertes(genre, mesures, fichier) {
  const c = CONSEILS[genre];
  const liste = [];
  if (fichier && !FORMATS.includes(fichier.type)) liste.push('Format non accepté : JPEG, PNG ou WebP.');
  if (mesures.illisible) liste.push('Image illisible.');
  if (mesures.largeur && (mesures.largeur < c.largeur || mesures.hauteur < c.hauteur)) liste.push(`Image petite : ${c.largeur} × ${c.hauteur} points au moins pour rester nette.`);
  if (mesures.poids > POIDS_MAX) liste.push('Trop lourde : 3 Mo au maximum, l\'envoi sera refusé.');
  else if (mesures.poids > c.poids * 1024) liste.push(`Lourde pour les visiteurs : visez ${c.poids} Ko ou moins.`);
  return liste;
}

// La photo en place et le fichier choisi (pas encore envoyé).
export function usePhoto(genre, element) {
  const { version } = useAdmin();
  const [fichier, setFichier] = useState(null);
  const [apercu, setApercu] = useState(null);
  const [tour, setTour] = useState(0); // vide le choix de fichier après l'envoi

  useEffect(() => {
    if (!fichier) {
      setApercu(null);
      return undefined;
    }
    const url = URL.createObjectURL(fichier);
    setApercu(url);
    return () => URL.revokeObjectURL(url);
  }, [fichier]);

  const image = element?.image;
  const nom = image?.fichier || `${element?.id}.jpg`;
  const actuelle = image || element?.photo ? `/images/${genre}/${encodeURIComponent(nom)}?v=${version}` : null;
  const montree = apercu ?? actuelle;
  const mesures = useMesures(montree, apercu ? fichier : null);

  return {
    genre,
    image,
    fichier,
    choisir: setFichier,
    tour,
    vider: () => {
      setFichier(null);
      setTour((t) => t + 1);
    },
    actuelle,
    montree,
    mesures,
    aSignaler: montree ? alertes(genre, mesures, fichier) : [],
    // Le fichier choisi, en base 64, pour l'envoi.
    async contenu() {
      if (!fichier) return undefined;
      if (fichier.size > POIDS_MAX) throw new ErreurAdmin('Photo trop lourde.', 413, { fichier: 'Photo trop lourde : 3 Mo au maximum.', 'photo.fichier': 'Photo trop lourde : 3 Mo au maximum.' });
      return lireFichier(fichier);
    },
  };
}

// La zone de dépôt, puis le poids, les dimensions et les alertes.
export function ChampFichier({ photo, erreur, onChoisir, name = 'fichier' }) {
  const [survol, setSurvol] = useState(false);
  const { fichier, actuelle, montree, mesures, aSignaler, tour } = photo;
  return (
    <>
      <Champ libelle={actuelle ? 'Remplacer la photo' : 'Ajouter une photo'} erreur={erreur}>
        {(a) => (
          <div className={`admin-depot${survol ? ' survol' : ''}`} onDragEnter={() => setSurvol(true)} onDragLeave={() => setSurvol(false)} onDrop={() => setSurvol(false)}>
            {/* Le champ couvre toute la zone : clic, clavier et dépôt sont ceux du navigateur. */}
            <input
              key={tour}
              type="file"
              name={name}
              accept={FORMATS.join(',')}
              {...a}
              onChange={(e) => { photo.choisir(e.target.files[0] ?? null); onChoisir?.(); }}
            />
            <p aria-hidden="true"><strong>Glissez une photo ici</strong> ou cliquez pour la choisir</p>
            <p className="admin-aide">{fichier ? `Choisie : ${fichier.name} (pas encore enregistrée)` : 'JPEG, PNG ou WebP, 3 Mo au maximum.'}</p>
          </div>
        )}
      </Champ>
      <div role="status" className="admin-mesures">
        {montree && (mesures.largeur || mesures.poids) && (
          <p>{fichier ? 'Photo choisie' : 'Photo en place'} : {[mesures.largeur && `${mesures.largeur} × ${mesures.hauteur} points`, mesures.poids && poidsTexte(mesures.poids)].filter(Boolean).join(', ')}</p>
        )}
        {aSignaler.map((t) => <p key={t} className="admin-alerte"><Icone nom="alerte" taille={16} /> {t}</p>)}
      </div>
    </>
  );
}

// La photo telle que le site la montre, avec les styles du site.
export function Apercu({ photo, element, alt }) {
  const { genre, montree: src, fichier, image } = photo;
  const ere = useEreDe(genre === 'oeuvres' ? element : undefined);
  const cadrage = fichier ? undefined : image?.cadrage;
  if (!src) return <p className="admin-vide">Pas encore de photo : le site montre une tuile unie.</p>;
  const planche = (texte) => (
    <span className="planche" data-ere={ere}>
      <img className="planche-dessin planche-photo planche-chargee" src={src} alt={texte} style={cadrage ? { objectPosition: cadrage } : undefined} />
    </span>
  );
  const fond = <span style={{ '--image': `url("${src}")` }} />;
  if (genre === 'oeuvres') {
    return (
      <div className="admin-apercus">
        <figure>
          <div className="carte">
            {planche(alt)}
            <div className="cartel">
              <p className="cartel-titre">{element.titre}</p>
              <p className="cartel-meta">{anneeTexte(element)}</p>
            </div>
          </div>
          <figcaption>Carte, dans les salles et la collection</figcaption>
        </figure>
        <figure>
          <div className="admin-mur"><span className="cadre">{planche('')}</span></div>
          <figcaption>Cadre de la visite</figcaption>
        </figure>
      </div>
    );
  }
  return (
    <div className="admin-apercus">
      <figure>
        <div className="carte tuile">
          <span className="tuile-image" role="img" aria-label={alt}>{fond}</span>
          {genre === 'salles' && <div className="cartel"><p className="cartel-titre">{element.nom}</p></div>}
        </div>
        <figcaption>{genre === 'salles' ? 'Tuile de la salle' : 'Image de l\'époque'}</figcaption>
      </figure>
      <figure>
        <div className="admin-mur"><span className="admin-entree" aria-hidden="true">{fond}</span></div>
        <figcaption>{genre === 'salles' ? 'Entrée de la salle, dans la visite' : 'En fond, recadrée en bandeau'}</figcaption>
      </figure>
    </div>
  );
}

export const LICENCE_AIDE = 'Photos libres seulement : domaine public, CC BY, CC BY-SA…';

// La photo d'une salle ou d'une époque, avec ses crédits. (Celle d'une œuvre s'enregistre avec
// sa fiche.)
export default function FormulairePhoto({ genre, element }) {
  const { auDeconnecte, actualiser } = useAdmin();
  const photo = usePhoto(genre, element);
  const { image, fichier } = photo;
  const enPlace = () => ({
    alt: image?.alt ?? '', credit: image?.credit ?? '', licence: image?.licence ?? '', source: image?.source ?? '',
  });
  const [credits, setCredits] = useState(enPlace);
  const envoi = useEnvoi(auDeconnecte);
  const modifie = Boolean(fichier) || JSON.stringify(credits) !== JSON.stringify(enPlace());
  useFiche(envoi.formulaire, modifie);
  const champ = (nom) => ({
    name: nom,
    valeur: credits[nom],
    erreur: envoi.champs[nom],
    onValeur: (v) => { setCredits((c) => ({ ...c, [nom]: v })); envoi.oublier(nom); },
  });

  async function envoyer(e) {
    e.preventDefault();
    if (envoi.enCours || !modifie) return;
    const fait = await envoi.envoyer(async () => {
      const nouvelle = await appeler(`/photos/${genre}/${element.id}`, 'PUT', { ...credits, contenu: await photo.contenu() });
      await actualiser();
      return nouvelle;
    }, fichier ? 'Photo enregistrée.' : 'Crédits enregistrés.');
    if (!fait) return;
    photo.vider();
    setCredits({ alt: fait.resultat.alt ?? '', credit: fait.resultat.credit ?? '', licence: fait.resultat.licence ?? '', source: fait.resultat.source ?? '' });
  }

  function annuler() {
    photo.vider();
    setCredits(enPlace());
    envoi.effacer();
  }

  return (
    <form ref={envoi.formulaire} className="admin-formulaire admin-photo" onSubmit={envoyer} noValidate aria-labelledby={`photo-${element.id}`}>
      <h2 id={`photo-${element.id}`}>Photo</h2>
      <Sommaire envoi={envoi} noms={NOMS} />
      <ChampFichier photo={photo} erreur={envoi.champs.fichier} onChoisir={() => envoi.oublier('fichier')} />
      <Apercu photo={photo} element={element} alt={credits.alt} />
      <Texte libelle="Texte de remplacement de la photo" lignes={3} caracteres={500} {...champ('alt')} />
      <div className="admin-rang">
        <Texte libelle="Crédit (auteur)" {...champ('credit')} />
        <Texte libelle="Licence" aide={LICENCE_AIDE} {...champ('licence')} />
      </div>
      <Texte libelle="Source de la photo (adresse https)" inputMode="url" {...champ('source')} />
      <Barre envoi={envoi} modifie={modifie} libelle="Enregistrer la photo" onAnnuler={annuler} />
    </form>
  );
}
