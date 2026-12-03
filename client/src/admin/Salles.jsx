import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTitre } from '../hooks/useTitre.js';
import { appeler } from './api.js';
import { Bilan, Choix, Supprimer, Texte, useEnvoi } from './formulaire.jsx';
import FormulairePhoto from './Photo.jsx';
import { useAdmin } from './contexte.js';

export function Salles() {
  useTitre('Espace admin : salles');
  const { contenu: { salles, epoques } } = useAdmin();
  return (
    <div className="admin-colonnes">
      <section aria-labelledby="titre-salles-admin">
        <div className="section-titre">
          <h2 id="titre-salles-admin">Salles</h2>
          <Link className="bouton bouton-principal" to="/admin/salles/nouvelle">Nouvelle salle</Link>
        </div>
        <ol className="admin-liste">
          {salles.map((s) => (
            <li key={s.id}>
              <Link to={`/admin/salles/${s.id}`}>{s.nom}</Link>
              <span>{s.nombreOeuvres} œuvre{s.nombreOeuvres > 1 ? 's' : ''}</span>
            </li>
          ))}
        </ol>
      </section>
      <section aria-labelledby="titre-epoques-admin">
        <h2 id="titre-epoques-admin">Photos des époques</h2>
        <ul className="admin-liste">
          {epoques.map((e) => (
            <li key={e.id}>
              <Link to={`/admin/epoques/${e.id}`}>{e.nom}</Link>
              <span>{e.image || e.photo ? 'avec photo' : 'sans photo'}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function Epoque() {
  const { id } = useParams();
  const { contenu: { epoques } } = useAdmin();
  const epoque = epoques.find((e) => e.id === id);
  useTitre(`Espace admin : photo de l'époque`);
  if (!epoque) return <p>Aucune époque « {id} ». <Link to="/admin/salles">Retour</Link></p>;
  return (
    <div className="etroit-admin">
      <p><Link to="/admin/salles">← Salles et époques</Link></p>
      <h2>{epoque.nom}</h2>
      <FormulairePhoto key={epoque.id} genre="epoques" element={epoque} />
    </div>
  );
}

export function Salle() {
  const { id } = useParams();
  const { contenu: { salles } } = useAdmin();
  const salle = salles.find((s) => s.id === id);
  if (id && !salle) return <p>Aucune salle « {id} ». <Link to="/admin/salles">Retour</Link></p>;
  return <FicheSalle key={id ?? 'nouvelle'} salle={salle} />;
}

function FicheSalle({ salle }) {
  useTitre(salle ? `Espace admin : ${salle.nom}` : 'Espace admin : nouvelle salle');
  const { contenu: { salles }, auDeconnecte, actualiser } = useAdmin();
  const naviguer = useNavigate();
  const creee = useLocation().state?.creee;
  const positions = salles.length + (salle ? 0 : 1);
  const [valeurs, setValeurs] = useState(() => ({
    id: '',
    nom: salle?.nom ?? '',
    sousTitre: salle?.sousTitre ?? '',
    description: salle?.description ?? '',
    emoji: salle?.emoji ?? '🏛️',
    couleur: salle?.couleur ?? '#2f6f80',
    ordre: String(salle ? salles.indexOf(salle) + 1 : positions),
    speciale: salle?.speciale ?? false,
  }));
  const envoi = useEnvoi(auDeconnecte);
  const champ = (nom) => ({ name: nom, valeur: valeurs[nom], erreur: envoi.champs[nom], onValeur: (v) => setValeurs((x) => ({ ...x, [nom]: v })) });

  async function enregistrer(e) {
    e.preventDefault();
    const corps = { ...valeurs, id: valeurs.id.trim(), ordre: Number(valeurs.ordre) };
    const fait = await envoi.envoyer(async () => {
      const enregistree = await appeler(salle ? `/salles/${salle.id}` : '/salles', salle ? 'PUT' : 'POST', corps);
      await actualiser();
      return enregistree;
    }, 'Salle enregistrée.');
    if (fait && !salle) naviguer(`/admin/salles/${fait.resultat.id}`, { replace: true, state: { creee: true } });
  }

  const supprimer = () => envoi.envoyer(async () => {
    await appeler(`/salles/${salle.id}`, 'DELETE');
    naviguer('/admin/salles', { replace: true });
    await actualiser();
  }, '');

  return (
    <>
      <p><Link to="/admin/salles">← Salles et époques</Link></p>
      <h2>{salle ? salle.nom : 'Nouvelle salle'}</h2>
      {salle && <p><Link to={`/salles/${salle.id}`}>Voir sa page publique</Link></p>}
      {creee && <p className="admin-reussite" role="status">Salle créée. Vous pouvez maintenant ajouter sa photo.</p>}
      <div className={salle ? 'admin-colonnes' : undefined}>
        <form ref={envoi.formulaire} className="admin-formulaire" onSubmit={enregistrer} noValidate aria-label="Salle">
          {!salle && <Texte libelle="Identifiant (dans l'adresse de la page)" aide="Lettres sans accent, chiffres et tirets. Il ne se change plus ensuite." spellCheck={false} autoCapitalize="none" {...champ('id')} />}
          <Texte libelle="Nom" {...champ('nom')} />
          <Texte libelle="Sous-titre" {...champ('sousTitre')} />
          <Texte libelle="Description" lignes={4} {...champ('description')} />
          <div className="admin-rang">
            <Texte libelle="Emoji" {...champ('emoji')} />
            <Texte libelle="Couleur" aide="Assez foncée pour du texte blanc, par exemple #1f7a4d." spellCheck={false} {...champ('couleur')} />
            <Choix libelle="Position" {...champ('ordre')}>
              {Array.from({ length: positions }, (_, i) => <option key={i} value={String(i + 1)}>{i + 1}</option>)}
            </Choix>
          </div>
          <label className="option">
            <input type="checkbox" checked={valeurs.speciale} onChange={(e) => setValeurs((x) => ({ ...x, speciale: e.target.checked }))} />
            <span>Salle spéciale, à part des thèmes</span>
          </label>
          <Bilan envoi={envoi} />
          <div className="actions">
            <button type="submit" className="bouton bouton-principal" disabled={envoi.enCours}>{salle ? 'Enregistrer' : 'Créer la salle'}</button>
            {salle && (
              <Supprimer
                libelle="Supprimer la salle"
                question={`Supprimer la salle « ${salle.nom} » ?`}
                consequence="Seule une salle vide peut être supprimée. Cela ne s'annule pas."
                desactive={envoi.enCours}
                onConfirmer={supprimer}
              />
            )}
          </div>
        </form>
        {salle && <FormulairePhoto key={salle.id} genre="salles" element={salle} />}
      </div>
    </>
  );
}
