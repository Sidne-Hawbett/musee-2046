import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTitre } from '../hooks/useTitre.js';
import { LIBELLES_TYPE } from '../stores/musee.js';
import { appeler } from './api.js';
import { Bilan, Choix, Supprimer, Texte, useEnvoi } from './formulaire.jsx';
import FormulairePhoto from './Photo.jsx';
import { useAdmin } from './contexte.js';

const vierge = (salle) => ({
  id: '', titre: '', annee: '', salle, type: 'reel', emoji: '🖼️', alt: '', texte: '', facile: '', origine2026: '', narration: '',
  sources: [{ titre: '', url: '' }],
});

const versChamps = (o) => ({
  ...vierge(o.salle),
  ...Object.fromEntries(['id', 'titre', 'salle', 'type', 'emoji', 'alt', 'texte', 'facile', 'origine2026', 'narration'].map((k) => [k, o[k] ?? ''])),
  annee: o.annee == null ? '' : String(o.annee),
  sources: o.sources.map((s) => ({ titre: s.titre, url: s.url })),
});

export default function Oeuvre() {
  const { id } = useParams();
  const { contenu } = useAdmin();
  const oeuvre = contenu.oeuvres.find((o) => o.id === id);
  if (id && !oeuvre) {
    return <p>Aucune œuvre « {id} ». <Link to="/admin/oeuvres">Retour à la liste</Link></p>;
  }
  return <Fiche key={id ?? 'nouvelle'} oeuvre={oeuvre} />;
}

function Fiche({ oeuvre }) {
  useTitre(oeuvre ? `Espace admin : ${oeuvre.titre}` : 'Espace admin : nouvelle œuvre');
  const { contenu: { salles }, auDeconnecte, actualiser } = useAdmin();
  const naviguer = useNavigate();
  const creee = useLocation().state?.creee;
  const [valeurs, setValeurs] = useState(() => (oeuvre ? versChamps(oeuvre) : vierge(salles[0]?.id ?? '')));
  const envoi = useEnvoi(auDeconnecte);
  const champ = (nom) => ({ name: nom, valeur: valeurs[nom], erreur: envoi.champs[nom], onValeur: (v) => setValeurs((x) => ({ ...x, [nom]: v })) });
  const changerSource = (i, cle, v) => setValeurs((x) => ({ ...x, sources: x.sources.map((s, j) => (j === i ? { ...s, [cle]: v } : s)) }));

  async function enregistrer(e) {
    e.preventDefault();
    const annee = valeurs.annee.trim();
    const corps = {
      ...valeurs,
      id: valeurs.id.trim(),
      annee: annee === '' ? null : /^\d{4}$/.test(annee) ? Number(annee) : annee,
      // Une ligne de source laissée vide ne compte pas.
      sources: valeurs.sources.filter((s) => s.titre.trim() || s.url.trim()),
    };
    setValeurs((x) => ({ ...x, sources: corps.sources.length ? corps.sources : [{ titre: '', url: '' }] }));
    const fait = await envoi.envoyer(async () => {
      const enregistree = await appeler(oeuvre ? `/oeuvres/${oeuvre.id}` : '/oeuvres', oeuvre ? 'PUT' : 'POST', corps);
      await actualiser();
      return enregistree;
    }, 'Œuvre enregistrée.');
    if (fait && !oeuvre) naviguer(`/admin/oeuvres/${fait.resultat.id}`, { replace: true, state: { creee: true } });
  }

  async function supprimer() {
    const fait = await envoi.envoyer(async () => {
      await appeler(`/oeuvres/${oeuvre.id}`, 'DELETE');
      naviguer('/admin/oeuvres', { replace: true });
      await actualiser();
    }, '');
    return fait;
  }

  return (
    <>
      <p><Link to="/admin/oeuvres">← Toutes les œuvres</Link></p>
      <h2>{oeuvre ? oeuvre.titre : 'Nouvelle œuvre'}</h2>
      {oeuvre && <p><Link to={`/oeuvres/${oeuvre.id}`}>Voir sa page publique</Link></p>}
      {creee && <p className="admin-reussite" role="status">Œuvre créée. Vous pouvez maintenant ajouter sa photo.</p>}

      <div className={oeuvre ? 'admin-colonnes' : undefined}>
        <form ref={envoi.formulaire} className="admin-formulaire" onSubmit={enregistrer} noValidate aria-label="Fiche">
          {!oeuvre && <Texte libelle="Identifiant (dans l'adresse de la page)" aide="Lettres sans accent, chiffres et tirets : premiere-greffe. Il ne se change plus ensuite." spellCheck={false} autoCapitalize="none" {...champ('id')} />}
          <Texte libelle="Titre" {...champ('titre')} />
          <div className="admin-rang">
            <Texte libelle="Année (vide : sans date)" inputMode="numeric" {...champ('annee')} />
            <Choix libelle="Type" {...champ('type')}>
              {Object.entries(LIBELLES_TYPE).map(([v, nom]) => <option key={v} value={v}>{nom}</option>)}
            </Choix>
          </div>
          <div className="admin-rang">
            <Choix libelle="Salle" {...champ('salle')}>
              {salles.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
            </Choix>
            <Texte libelle="Emoji" {...champ('emoji')} />
          </div>
          <Texte libelle="Description de l'image (texte de remplacement)" lignes={3} {...champ('alt')} />
          <Texte libelle="Texte" lignes={8} {...champ('texte')} />
          <Texte libelle="Texte facile à lire (facultatif)" lignes={5} {...champ('facile')} />
          <Texte libelle="Origine en 2026 (facultatif, pour un futur)" lignes={4} {...champ('origine2026')} />
          <Texte libelle="Souvenir du Voyageur (facultatif)" lignes={3} aide="N'ajoutez aucun fait nouveau." {...champ('narration')} />

          <fieldset className="admin-sources">
            <legend>Sources</legend>
            {envoi.champs.sources && <p className="admin-erreur-champ" id="erreur-sources">{envoi.champs.sources}</p>}
            {valeurs.sources.map((s, i) => (
              <div className="admin-source" key={i}>
                <Texte libelle={`Titre de la source ${i + 1}`} valeur={s.titre} erreur={envoi.champs[`sources.${i}.titre`]} onValeur={(v) => changerSource(i, 'titre', v)} {...(envoi.champs.sources && i === 0 ? { 'aria-invalid': true, 'aria-describedby': 'erreur-sources' } : {})} />
                <Texte libelle={`Adresse de la source ${i + 1}`} inputMode="url" valeur={s.url} erreur={envoi.champs[`sources.${i}.url`]} onValeur={(v) => changerSource(i, 'url', v)} />
                <button type="button" className="bouton bouton-petit" onClick={() => setValeurs((x) => ({ ...x, sources: x.sources.filter((_, j) => j !== i) }))}>
                  Retirer<span className="visuellement-cache"> la source {i + 1}</span>
                </button>
              </div>
            ))}
            <button type="button" className="bouton bouton-petit" disabled={valeurs.sources.length >= 10} onClick={() => setValeurs((x) => ({ ...x, sources: [...x.sources, { titre: '', url: '' }] }))}>
              Ajouter une source
            </button>
          </fieldset>

          <Bilan envoi={envoi} />
          <div className="actions">
            <button type="submit" className="bouton bouton-principal" disabled={envoi.enCours}>{oeuvre ? 'Enregistrer' : 'Créer l\'œuvre'}</button>
            {oeuvre && (
              <Supprimer
                libelle="Supprimer l'œuvre"
                question={`Supprimer « ${oeuvre.titre} » ?`}
                consequence="Sa fiche, ses votes et les liens qui mènent à elle seront effacés. Cela ne s'annule pas."
                desactive={envoi.enCours}
                onConfirmer={supprimer}
              />
            )}
          </div>
        </form>

        {oeuvre && (
          <FormulairePhoto
            key={oeuvre.id}
            genre="oeuvres"
            element={oeuvre}
            altParDefaut={oeuvre.alt}
            onEnregistre={(image) => setValeurs((x) => ({ ...x, alt: image.alt }))}
          />
        )}
      </div>
    </>
  );
}
