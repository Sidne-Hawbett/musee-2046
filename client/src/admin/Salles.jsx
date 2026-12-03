import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTitre } from '../hooks/useTitre.js';
import { appeler } from './api.js';
import { Barre, Choix, Section, Sommaire, Supprimer, Texte, useEnvoi } from './formulaire.jsx';
import { EnTete, useCoquille, useFiche, Vide } from './coquille.jsx';
import { nOeuvres } from './etat.js';
import FormulairePhoto from './Photo.jsx';
import { useAdmin } from './contexte.js';

const LISTE = { vers: '/admin/salles', texte: 'Salles et époques' };

const Vignette = ({ element, couleur }) => (
  <span className="admin-pastille" style={couleur ? { background: couleur } : undefined} aria-hidden="true">
    {element.photo && <img src={element.photo} alt="" loading="lazy" />}
  </span>
);

const avecPhoto = (e) => Boolean(e.photo);

export function Salles() {
  useTitre('Espace admin : salles et époques');
  const { contenu: { salles, epoques } } = useAdmin();
  const ligne = (e, vers, detail) => (
    <li key={e.id}>
      <Link to={vers}>
        <Vignette element={e} couleur={e.couleur} />
        <span className="admin-ligne-nom">{e.nom}</span>
        <span className="admin-ligne-detail">{detail}</span>
        {!avecPhoto(e) && <span className="admin-etiquette">sans photo</span>}
      </Link>
    </li>
  );
  return (
    <>
      <EnTete titre="Salles et époques" action={<Link className="bouton bouton-principal" to="/admin/salles/nouvelle">+ Ajouter une salle</Link>} />
      <div className="admin-colonnes egales">
        <section aria-labelledby="titre-salles-admin">
          <h2 id="titre-salles-admin">Salles</h2>
          <ol className="admin-lignes">
            {salles.map((s) => ligne(s, `/admin/salles/${s.id}`, nOeuvres(s.nombreOeuvres)))}
          </ol>
        </section>
        <section aria-labelledby="titre-epoques-admin">
          <h2 id="titre-epoques-admin">Photos des époques</h2>
          <ul className="admin-lignes">
            {epoques.map((e) => ligne(e, `/admin/epoques/${e.id}`, e.debut == null ? 'sans date' : `${e.debut}–${e.fin}`))}
          </ul>
        </section>
      </div>
    </>
  );
}

function Introuvable({ quoi }) {
  return (
    <>
      <EnTete titre={`${quoi} introuvable`} fil={[LISTE]} />
      <Vide><Link className="bouton" to="/admin/salles">Voir la liste</Link></Vide>
    </>
  );
}

export function Epoque() {
  const { id } = useParams();
  const { contenu: { epoques } } = useAdmin();
  const epoque = epoques.find((e) => e.id === id);
  useTitre(`Espace admin : ${epoque?.nom ?? 'époque'}`);
  if (!epoque) return <Introuvable quoi="Époque" />;
  return (
    <>
      <EnTete titre={epoque.nom} fil={[LISTE]} />
      <FormulairePhoto key={epoque.id} genre="epoques" element={epoque} />
    </>
  );
}

export function Salle() {
  const { id } = useParams();
  const { contenu: { salles } } = useAdmin();
  const salle = salles.find((s) => s.id === id);
  if (id && !salle) return <Introuvable quoi="Salle" />;
  return <FicheSalle key={id ?? 'nouvelle'} salle={salle} />;
}

const NOMS = { id: 'Identifiant', nom: 'Nom', sousTitre: 'Sous-titre', description: 'Description', emoji: 'Emoji', couleur: 'Couleur', ordre: 'Position' };
const COULEUR = /^#[0-9a-f]{6}$/i;

function FicheSalle({ salle }) {
  useTitre(salle ? `Espace admin : ${salle.nom}` : 'Espace admin : nouvelle salle');
  const { contenu: { salles }, auDeconnecte, actualiser } = useAdmin();
  const coquille = useCoquille();
  const naviguer = useNavigate();
  const positions = salles.length + (salle ? 0 : 1);
  const depart = () => ({
    id: '',
    nom: salle?.nom ?? '',
    sousTitre: salle?.sousTitre ?? '',
    description: salle?.description ?? '',
    emoji: salle?.emoji ?? '🏛️',
    couleur: salle?.couleur ?? '#2f6f80',
    ordre: String(salle ? salles.indexOf(salle) + 1 : positions),
    speciale: salle?.speciale ?? false,
  });
  const [valeurs, setValeurs] = useState(depart);
  const envoi = useEnvoi(auDeconnecte);
  const suppression = useEnvoi(auDeconnecte);
  const modifie = JSON.stringify(valeurs) !== JSON.stringify(depart());
  useFiche(envoi.formulaire, modifie);
  const champ = (nom) => ({
    name: nom,
    valeur: valeurs[nom],
    erreur: envoi.champs[nom],
    onValeur: (v) => { setValeurs((x) => ({ ...x, [nom]: v })); envoi.oublier(nom); },
  });

  async function enregistrer(e) {
    e.preventDefault();
    if (envoi.enCours || (salle && !modifie)) return;
    // Le serveur retire les espaces autour des textes : le formulaire fait de même.
    const propres = Object.fromEntries(Object.entries(valeurs).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
    setValeurs(propres);
    const fait = await envoi.envoyer(async () => {
      const enregistree = await appeler(salle ? `/salles/${salle.id}` : '/salles', salle ? 'PUT' : 'POST', { ...propres, ordre: Number(propres.ordre) });
      await actualiser();
      return enregistree;
    }, salle ? 'Salle enregistrée.' : 'Salle créée. Vous pouvez maintenant ajouter sa photo.');
    if (fait && !salle) {
      coquille.liberer();
      naviguer(`/admin/salles/${fait.resultat.id}`, { replace: true });
    }
  }

  function annuler() {
    if (!salle) return naviguer('/admin/salles');
    setValeurs(depart());
    return envoi.effacer();
  }

  const supprimer = () => suppression.envoyer(async () => {
    await appeler(`/salles/${salle.id}`, 'DELETE');
    coquille.liberer();
    naviguer('/admin/salles', { replace: true });
    await actualiser();
  }, `Salle « ${salle.nom} » supprimée.`);

  return (
    <>
      <EnTete
        titre={salle ? salle.nom : 'Nouvelle salle'}
        fil={[LISTE]}
        action={salle && <Link className="bouton" to={`/salles/${salle.id}`} target="_blank" rel="noopener">Voir sa page publique ↗<span className="visuellement-cache"> (nouvel onglet)</span></Link>}
      />
      <form ref={envoi.formulaire} className="admin-formulaire" onSubmit={enregistrer} noValidate aria-label="Salle">
        <Sommaire envoi={envoi} noms={NOMS} />
        <Section titre="Essentiel">
          {!salle && <Texte libelle="Identifiant (dans l'adresse de la page)" aide="Lettres sans accent, chiffres et tirets. Il ne se change plus ensuite." spellCheck={false} autoCapitalize="none" maxLength={60} {...champ('id')} />}
          <Texte libelle="Nom" caracteres={60} {...champ('nom')} />
          <Texte libelle="Sous-titre" caracteres={120} {...champ('sousTitre')} />
          <Texte libelle="Description" lignes={4} caracteres={500} {...champ('description')} />
        </Section>
        <Section titre="Apparence">
          <div className="admin-rang">
            <Texte libelle="Emoji" {...champ('emoji')} />
            <Texte libelle="Couleur" aide="Assez foncée pour du texte blanc, par exemple #1f7a4d." spellCheck={false} maxLength={7} {...champ('couleur')} />
            <Choix libelle="Position" {...champ('ordre')}>
              {Array.from({ length: positions }, (_, i) => <option key={i} value={String(i + 1)}>{i + 1}</option>)}
            </Choix>
          </div>
          {COULEUR.test(valeurs.couleur) && <p className="admin-couleur" style={{ background: valeurs.couleur }}>Aperçu : texte blanc sur cette couleur</p>}
          <label className="option">
            <input type="checkbox" checked={valeurs.speciale} onChange={(e) => setValeurs((x) => ({ ...x, speciale: e.target.checked }))} />
            <span>Salle spéciale, à part des thèmes</span>
          </label>
        </Section>
        <Barre envoi={envoi} modifie={modifie} creation={!salle} libelle={salle ? 'Enregistrer' : 'Créer la salle'} enCours={salle ? undefined : 'Création…'} onAnnuler={annuler} />
      </form>

      {salle && (
        <>
          <FormulairePhoto key={salle.id} genre="salles" element={salle} />
          <section ref={suppression.formulaire} className="admin-danger-zone" aria-labelledby="titre-supprimer">
            <h2 id="titre-supprimer">Suppression</h2>
            <Sommaire envoi={suppression} />
            <Supprimer
              libelle="Supprimer la salle"
              question={`Supprimer la salle « ${salle.nom} » ?`}
              consequence={<><p>La salle est vide : elle disparaît du musée et les autres salles sont renumérotées.</p><p>Cela ne s'annule pas.</p></>}
              onConfirmer={supprimer}
              enCours={suppression.enCours}
              raison={salle.nombreOeuvres ? `Cette salle contient ${nOeuvres(salle.nombreOeuvres)} : déplacez-les ou supprimez-les d'abord.` : undefined}
            />
          </section>
        </>
      )}
    </>
  );
}
