import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTitre } from '../hooks/useTitre.js';
import { LIBELLES_TYPE } from '../stores/musee.js';
import { appeler } from './api.js';
import { Barre, Choix, Section, Sommaire, Supprimer, Texte, useEnvoi } from './formulaire.jsx';
import { EnTete, useCoquille, useFiche, Vide } from './coquille.jsx';
import { LIMITES_MOTS } from './etat.js';
import FormulairePhoto from './Photo.jsx';
import { useAdmin } from './contexte.js';

const sourceVide = () => ({ titre: '', url: '' });

const vierge = (salle) => ({
  id: '', titre: '', annee: '', salle, type: 'reel', emoji: '🖼️', alt: '', texte: '', facile: '', origine2026: '', narration: '',
  sources: [sourceVide()],
});

const versChamps = (o) => ({
  ...vierge(o.salle),
  ...Object.fromEntries(['id', 'titre', 'salle', 'type', 'emoji', 'alt', 'texte', 'facile', 'origine2026', 'narration'].map((k) => [k, o[k] ?? ''])),
  annee: o.annee == null ? '' : String(o.annee),
  sources: o.sources.length ? o.sources.map((s) => ({ titre: s.titre, url: s.url })) : [sourceVide()],
});

const NOMS = {
  id: 'Identifiant', titre: 'Titre', annee: 'Année', type: 'Type', salle: 'Salle', emoji: 'Emoji', alt: 'Description de l\'image',
  texte: 'Texte', facile: 'Texte facile à lire', origine2026: 'Origine en 2026', narration: 'Souvenir du Voyageur', sources: 'Sources',
};
const nomDeSource = (cle) => {
  const [, i, champ] = cle.split('.');
  return `${champ === 'url' ? 'Adresse' : 'Titre'} de la source ${Number(i) + 1}`;
};

export default function Oeuvre() {
  const { id } = useParams();
  const { contenu } = useAdmin();
  const oeuvre = contenu.oeuvres.find((o) => o.id === id);
  if (id && !oeuvre) {
    return (
      <>
        <EnTete titre="Œuvre introuvable" fil={[{ vers: '/admin/oeuvres', texte: 'Œuvres' }]} />
        <Vide><p>Aucune œuvre « {id} ».</p><Link className="bouton" to="/admin/oeuvres">Voir la liste</Link></Vide>
      </>
    );
  }
  return <Fiche key={id ?? 'nouvelle'} oeuvre={oeuvre} />;
}

function Fiche({ oeuvre }) {
  useTitre(oeuvre ? `Espace admin : ${oeuvre.titre}` : 'Espace admin : nouvelle œuvre');
  const { contenu: { salles }, auDeconnecte, actualiser } = useAdmin();
  const coquille = useCoquille();
  const naviguer = useNavigate();
  const retour = useLocation().state?.retour ?? '';
  const depart = () => (oeuvre ? versChamps(oeuvre) : vierge(salles[0]?.id ?? ''));
  const [valeurs, setValeurs] = useState(depart);
  const [consequences, setConsequences] = useState(null);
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
  const changerSource = (i, cle, v) => {
    setValeurs((x) => ({ ...x, sources: x.sources.map((s, j) => (j === i ? { ...s, [cle]: v } : s)) }));
    envoi.oublier(`sources.${i}.${cle}`, 'sources');
  };
  const source = (i, cle) => ({
    name: `sources.${i}.${cle}`,
    valeur: valeurs.sources[i][cle],
    erreur: envoi.champs[`sources.${i}.${cle}`],
    onValeur: (v) => changerSource(i, cle, v),
  });
  const noms = new Proxy(NOMS, { get: (n, cle) => (String(cle).startsWith('sources.') ? nomDeSource(cle) : n[cle]) });

  async function enregistrer(e) {
    e.preventDefault();
    if (envoi.enCours || (oeuvre && !modifie)) return;
    const annee = valeurs.annee.trim();
    const corps = {
      ...valeurs,
      id: valeurs.id.trim(),
      annee: annee === '' ? null : /^\d{4}$/.test(annee) ? Number(annee) : annee,
      // Une ligne de source laissée vide ne compte pas.
      sources: valeurs.sources.filter((s) => s.titre.trim() || s.url.trim()),
    };
    setValeurs((x) => ({ ...x, sources: corps.sources.length ? corps.sources : [sourceVide()] }));
    const fait = await envoi.envoyer(async () => {
      const enregistree = await appeler(oeuvre ? `/oeuvres/${oeuvre.id}` : '/oeuvres', oeuvre ? 'PUT' : 'POST', corps);
      await actualiser();
      return enregistree;
    }, oeuvre ? 'Œuvre enregistrée.' : 'Œuvre créée. Vous pouvez maintenant ajouter sa photo.');
    if (!fait) return;
    if (oeuvre) setValeurs(versChamps(fait.resultat));
    else {
      coquille.liberer();
      naviguer(`/admin/oeuvres/${fait.resultat.id}`, { replace: true });
    }
  }

  function annuler() {
    if (!oeuvre) return naviguer('/admin/oeuvres');
    setValeurs(depart());
    return envoi.effacer();
  }

  function compter() {
    setConsequences(null);
    appeler(`/oeuvres/${oeuvre.id}/consequences`).then(setConsequences).catch((e) => (e.statut === 401 ? auDeconnecte() : setConsequences({ erreur: e.message })));
  }

  const supprimer = () => suppression.envoyer(async () => {
    await appeler(`/oeuvres/${oeuvre.id}`, 'DELETE');
    coquille.liberer();
    naviguer('/admin/oeuvres', { replace: true });
    await actualiser();
  }, `Œuvre « ${oeuvre.titre} » supprimée.`);

  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  let consequence = <p>Calcul des conséquences…</p>;
  if (consequences?.erreur) consequence = <p className="admin-erreur">{consequences.erreur}</p>;
  else if (consequences) {
    const { votes, liens } = consequences;
    consequence = (
      <>
        <p>La fiche sera effacée. {votes + liens === 0
          ? 'Aucun vote ni lien ne la concerne.'
          : `${pluriel(votes, 'vote')} et ${pluriel(liens, 'lien')} vers elle seront supprimés.`}</p>
        <p>Cela ne s'annule pas.</p>
      </>
    );
  }

  return (
    <>
      <EnTete
        titre={oeuvre ? oeuvre.titre : 'Nouvelle œuvre'}
        fil={[{ vers: `/admin/oeuvres${retour}`, texte: 'Œuvres' }]}
        action={oeuvre && <Link className="bouton" to={`/oeuvres/${oeuvre.id}`} target="_blank" rel="noopener">Voir sa page publique ↗<span className="visuellement-cache"> (nouvel onglet)</span></Link>}
      />

      <form ref={envoi.formulaire} className="admin-formulaire" onSubmit={enregistrer} noValidate aria-label="Fiche">
        <Sommaire envoi={envoi} noms={noms} />
        <Section titre="Essentiel">
          {!oeuvre && <Texte libelle="Identifiant (dans l'adresse de la page)" aide="Lettres sans accent, chiffres et tirets : premiere-greffe. Il ne se change plus ensuite." spellCheck={false} autoCapitalize="none" maxLength={60} {...champ('id')} />}
          <Texte libelle="Titre" caracteres={120} {...champ('titre')} />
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
          {/* Une photo en place : sa description se modifie avec elle, dans « Photo ». */}
          {(!oeuvre?.image || envoi.champs.alt) && <Texte libelle="Description de l'image (texte de remplacement)" lignes={3} caracteres={500} {...champ('alt')} />}
        </Section>

        <Section titre="Textes">
          <Texte libelle="Texte" lignes={8} mots={LIMITES_MOTS.texte} {...champ('texte')} />
          <Texte libelle="Texte facile à lire (facultatif)" lignes={5} mots={LIMITES_MOTS.facile} {...champ('facile')} />
          <Texte libelle="Origine en 2026 (facultatif, pour un futur)" lignes={4} mots={LIMITES_MOTS.origine2026} {...champ('origine2026')} />
          <Texte libelle="Souvenir du Voyageur (facultatif)" lignes={3} aide="N'ajoutez aucun fait nouveau." mots={LIMITES_MOTS.narration} {...champ('narration')} />
        </Section>

        <Section titre="Sources">
          {envoi.champs.sources && <p className="admin-erreur-champ" id="erreur-sources">{envoi.champs.sources}</p>}
          {valeurs.sources.map((s, i) => (
            <div className="admin-source" key={i}>
              <Texte libelle={`Titre de la source ${i + 1}`} {...source(i, 'titre')} {...(envoi.champs.sources && i === 0 ? { 'aria-invalid': true, 'aria-describedby': 'erreur-sources' } : {})} />
              <Texte libelle={`Adresse de la source ${i + 1}`} inputMode="url" {...source(i, 'url')} />
              <button type="button" className="bouton bouton-petit" onClick={() => setValeurs((x) => ({ ...x, sources: x.sources.filter((_, j) => j !== i) }))}>
                Retirer<span className="visuellement-cache"> la source {i + 1}</span>
              </button>
            </div>
          ))}
          <button type="button" className="bouton bouton-petit" disabled={valeurs.sources.length >= 10} onClick={() => setValeurs((x) => ({ ...x, sources: [...x.sources, sourceVide()] }))}>
            Ajouter une source
          </button>
        </Section>

        <Barre envoi={envoi} modifie={modifie} creation={!oeuvre} libelle={oeuvre ? 'Enregistrer' : 'Créer l\'œuvre'} enCours={oeuvre ? undefined : 'Création…'} onAnnuler={annuler} />
      </form>

      {oeuvre && (
        <>
          <FormulairePhoto
            key={oeuvre.id}
            genre="oeuvres"
            element={oeuvre}
            altParDefaut={oeuvre.alt}
            onEnregistre={(image) => setValeurs((x) => ({ ...x, alt: image.alt }))}
          />
          <section ref={suppression.formulaire} className="admin-danger-zone" aria-labelledby="titre-supprimer">
            <h2 id="titre-supprimer">Suppression</h2>
            <Sommaire envoi={suppression} />
            <Supprimer
              libelle="Supprimer l'œuvre"
              question={`Supprimer « ${oeuvre.titre} » ?`}
              consequence={consequence}
              onOuvrir={compter}
              onConfirmer={supprimer}
              enCours={suppression.enCours}
            />
          </section>
        </>
      )}
    </>
  );
}
