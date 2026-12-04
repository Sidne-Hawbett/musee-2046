// La fiche d'une œuvre, en deux colonnes : les textes à gauche ; la publication, la photo et la
// qualité à droite. Une seule barre enregistre le tout.
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Icone from '../components/Icone.jsx';
import { useTitre } from '../hooks/useTitre.js';
import { LIBELLES_TYPE } from '../stores/musee.js';
import { appeler } from './api.js';
import { BarreHaute, Choix, Section, Sommaire, Supprimer, Texte, useEnvoi } from './formulaire.jsx';
import { EnTete, useCoquille, useFiche, Vide } from './coquille.jsx';
import { compterMots, epoqueDe, LIMITES_MOTS } from './etat.js';
import { dateComplete, ilYA } from './journal.js';
import { Apercu, ChampFichier, LICENCE_AIDE, usePhoto } from './Photo.jsx';
import Sources, { nouvelleSource } from './Sources.jsx';
import { useAdmin } from './contexte.js';

// L'emoji n'apparaît nulle part sur le site : la fiche garde le sien sans le demander.
const vierge = (salle) => ({
  id: '', titre: '', annee: '', salle, type: 'reel', emoji: '🖼️', alt: '', texte: '', facile: '', origine2026: '', narration: '',
  sources: [nouvelleSource()],
});

const versChamps = (o) => ({
  ...vierge(o.salle),
  ...Object.fromEntries(['id', 'titre', 'salle', 'type', 'emoji', 'alt', 'texte', 'facile', 'origine2026', 'narration'].map((k) => [k, o[k] ?? ''])),
  annee: o.annee == null ? '' : String(o.annee),
  sources: o.sources.length ? o.sources.map(nouvelleSource) : [nouvelleSource()],
});

// Ce qui compte pour dire « modifiée » : une ligne de source vide ne compte pas.
const remplies = (sources) => sources.filter((s) => s.titre.trim() || s.url.trim()).map(({ titre, url }) => ({ titre, url }));
const forme = (v) => JSON.stringify({ ...v, sources: remplies(v.sources) });

const creditsDe = (image) => ({ credit: image?.credit ?? '', licence: image?.licence ?? '', source: image?.source ?? '' });

const NOMS = {
  id: 'Identifiant', titre: 'Titre', annee: 'Année', type: 'Type', salle: 'Salle', emoji: 'Emoji', alt: 'Description de l\'image',
  texte: 'Texte', facile: 'Texte facile à lire', origine2026: 'Origine en 2026', narration: 'Souvenir du Voyageur', sources: 'Sources',
  'photo.fichier': 'Photo', 'photo.credit': 'Crédit de la photo', 'photo.licence': 'Licence de la photo', 'photo.source': 'Source de la photo',
};
const nomDeSource = (cle) => {
  const [, i, champ] = cle.split('.');
  return `${champ === 'url' ? 'Adresse' : 'Titre'} de la source ${Number(i) + 1}`;
};
const noms = new Proxy(NOMS, { get: (n, cle) => (String(cle).startsWith('sources.') ? nomDeSource(cle) : n[cle]) });

const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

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
  const { contenu: { salles, epoques }, auDeconnecte, actualiser, version } = useAdmin();
  const coquille = useCoquille();
  const naviguer = useNavigate();
  const { state } = useLocation();
  const retour = state?.retour ?? '';
  const depart = () => (oeuvre ? versChamps(oeuvre) : vierge(salles[0]?.id ?? ''));
  const [valeurs, setValeurs] = useState(depart);
  const [credits, setCredits] = useState(() => creditsDe(oeuvre?.image));
  const photo = usePhoto('oeuvres', oeuvre);
  const [panneau, setPanneau] = useState(false);
  const aViser = useRef('photo.fichier');
  const dialogue = useRef(null);
  const [enregistre, setEnregistre] = useState(0);
  const [consequences, setConsequences] = useState(null);
  const [modification, setModification] = useState(undefined);
  const envoi = useEnvoi(auDeconnecte);
  const suppression = useEnvoi(auDeconnecte);

  const creditsModifies = JSON.stringify(credits) !== JSON.stringify(creditsDe(oeuvre?.image));
  const avecPhoto = Boolean(photo.montree);
  const modifie = forme(valeurs) !== forme(depart()) || Boolean(photo.fichier) || creditsModifies;
  useFiche(envoi.formulaire, modifie);

  const champ = (nom) => ({
    name: nom,
    valeur: valeurs[nom],
    erreur: envoi.champs[nom],
    onValeur: (v) => { setValeurs((x) => ({ ...x, [nom]: v })); envoi.oublier(nom); },
  });
  const credit = (nom) => ({
    name: `photo.${nom}`,
    valeur: credits[nom],
    erreur: envoi.champs[`photo.${nom}`],
    onValeur: (v) => { setCredits((c) => ({ ...c, [nom]: v })); envoi.oublier(`photo.${nom}`); },
  });

  const focuser = (nom) => envoi.formulaire.current?.querySelector(`[name="${nom}"]`)?.focus();
  const dansPanneau = (cle) => cle.startsWith('photo.') || (cle === 'alt' && avecPhoto);
  function ouvrirPanneau(cle = 'photo.fichier') {
    aViser.current = cle;
    setPanneau(true);
  }
  const aller = (cle) => (dansPanneau(cle) ? ouvrirPanneau(cle) : focuser(cle));

  useEffect(() => {
    if (!panneau) {
      if (dialogue.current.open) dialogue.current.close();
      return;
    }
    if (!dialogue.current.open) dialogue.current.showModal();
    focuser(aViser.current);
  }, [panneau]);

  // Des erreurs seulement dans la photo : son panneau s'ouvre sur la première.
  useEffect(() => {
    const cles = Object.keys(envoi.champs);
    if (cles.length && cles.every(dansPanneau)) ouvrirPanneau(cles[0]);
  }, [envoi.n]);

  // Arrivée depuis « À faire » : on va droit à ce qui manque.
  useEffect(() => {
    if (!state?.ouvrir) return undefined;
    // Après le focus que l'application pose au début de la page.
    const t = setTimeout(() => (state.ouvrir === 'photo' ? ouvrirPanneau() : focuser(state.ouvrir)), 150);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (oeuvre) appeler(`/oeuvres/${oeuvre.id}/modification`).then(setModification).catch((e) => e.statut === 401 && auDeconnecte());
  }, [version]);

  async function enregistrer(e) {
    e.preventDefault();
    if (envoi.enCours || (oeuvre && !modifie)) return;
    setPanneau(false);
    const annee = valeurs.annee.trim();
    const corps = {
      ...valeurs,
      id: valeurs.id.trim(),
      annee: annee === '' ? null : /^\d{4}$/.test(annee) ? Number(annee) : annee,
      sources: remplies(valeurs.sources),
    };
    const gardees = valeurs.sources.filter((s) => s.titre.trim() || s.url.trim());
    setValeurs((x) => ({ ...x, sources: gardees.length ? gardees : [nouvelleSource()] }));
    const fait = await envoi.envoyer(async () => {
      // La photo part avec la fiche, d'un seul envoi : tout passe, ou rien.
      if (photo.fichier || creditsModifies) corps.photo = { ...credits, alt: valeurs.alt, contenu: await photo.contenu() };
      const enregistree = await appeler(oeuvre ? `/oeuvres/${oeuvre.id}` : '/oeuvres', oeuvre ? 'PUT' : 'POST', corps);
      await actualiser();
      return enregistree;
    }, oeuvre ? '' : 'Œuvre créée.');
    if (!fait) return;
    if (!oeuvre) {
      coquille.liberer();
      naviguer(`/admin/oeuvres/${fait.resultat.id}`, { replace: true });
      return;
    }
    photo.vider();
    setCredits(creditsDe(fait.resultat.image));
    setValeurs(versChamps(fait.resultat));
    setEnregistre((n) => n + 1);
  }

  function annuler() {
    if (!oeuvre) return naviguer('/admin/oeuvres');
    setValeurs(depart());
    setCredits(creditsDe(oeuvre.image));
    photo.vider();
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

  const annee = /^\d{4}$/.test(valeurs.annee.trim()) ? Number(valeurs.annee) : null;
  const apercue = { ...oeuvre, id: valeurs.id, titre: valeurs.titre || 'Sans titre', annee, type: valeurs.type };
  const ere = epoqueDe(apercue, epoques);

  const nSources = remplies(valeurs.sources).length;
  const sourceVoulue = valeurs.type === 'reel' || Boolean(valeurs.origine2026.trim());
  const mots = (nom) => compterMots(valeurs[nom]);
  const qualite = [
    { cle: 'photo', juste: avecPhoto, texte: avecPhoto ? 'Photo' : 'Pas de photo', aller: () => ouvrirPanneau() },
    { cle: 'alt', juste: Boolean(valeurs.alt.trim()), texte: valeurs.alt.trim() ? 'Texte de remplacement' : 'Pas de texte de remplacement', aller: () => aller('alt') },
    {
      cle: 'sources',
      juste: nSources > 0 || !sourceVoulue,
      texte: nSources ? pluriel(nSources, 'source') : 'Aucune source',
      aller: () => (envoi.formulaire.current.querySelector('[name="sources.0.titre"]') ?? envoi.formulaire.current.querySelector('.bo-sources + .bouton, fieldset .bouton'))?.focus(),
    },
    ...['texte', 'facile', 'origine2026', 'narration']
      .filter((nom) => nom === 'texte' || mots(nom) > LIMITES_MOTS[nom])
      .map((nom) => ({
        cle: nom,
        juste: mots(nom) > 0 && mots(nom) <= LIMITES_MOTS[nom],
        texte: `${NOMS[nom]} : ${mots(nom)} / ${LIMITES_MOTS[nom]} mots`,
        aller: () => focuser(nom),
      })),
  ];
  const justes = qualite.filter((q) => q.juste).length;

  const description = <Texte libelle="Description de l'image (texte de remplacement)" lignes={3} caracteres={500} {...champ('alt')} />;

  return (
    <>
      <EnTete titre={oeuvre ? oeuvre.titre : 'Nouvelle œuvre'} fil={[{ vers: `/admin/oeuvres${retour}`, texte: 'Œuvres' }]} />

      <form ref={envoi.formulaire} className="bo-fiche" onSubmit={enregistrer} noValidate aria-label="Fiche">
        <Sommaire envoi={envoi} noms={noms} onAller={aller} />

        <div className="bo-principal">
          <Section titre="Essentiel">
            {!oeuvre && <Texte libelle="Identifiant (dans l'adresse de la page)" aide="Lettres sans accent, chiffres et tirets : premiere-greffe. Il ne se change plus ensuite." spellCheck={false} autoCapitalize="none" maxLength={60} {...champ('id')} />}
            <Texte libelle="Titre" caracteres={120} {...champ('titre')} />
            {/* Avec une photo, sa description se modifie à côté d'elle, dans le panneau « Photo ». */}
            {!avecPhoto && description}
          </Section>

          <Section titre="Textes">
            <Texte libelle="Texte" lignes={8} mots={LIMITES_MOTS.texte} {...champ('texte')} />
            <Texte libelle="Texte facile à lire (facultatif)" lignes={5} mots={LIMITES_MOTS.facile} {...champ('facile')} />
            <Texte libelle="Origine en 2026 (facultatif, pour un futur)" lignes={4} mots={LIMITES_MOTS.origine2026} {...champ('origine2026')} />
            <Texte libelle="Souvenir du Voyageur (facultatif)" lignes={3} aide="N'ajoutez aucun fait nouveau." mots={LIMITES_MOTS.narration} {...champ('narration')} />
          </Section>

          <Sources liste={valeurs.sources} changer={(f) => setValeurs((x) => ({ ...x, sources: f(x.sources) }))} envoi={envoi} />
        </div>

        <div className="bo-lateral">
          <section className="bo-carte bo-pile" aria-labelledby="titre-publication">
            <h2 id="titre-publication">Publication</h2>
            <Choix libelle="Type" {...champ('type')}>
              {Object.entries(LIBELLES_TYPE).map(([v, nom]) => <option key={v} value={v}>{nom}</option>)}
            </Choix>
            <Choix libelle="Salle" {...champ('salle')}>
              {salles.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
            </Choix>
            <Texte libelle="Année (vide : sans date)" inputMode="numeric" {...champ('annee')} />
            <p className="bo-info"><span>Époque</span> <strong>{ere?.nom ?? '—'}</strong></p>
            {oeuvre && (
              <>
                {modification !== undefined && (
                  <p className="admin-aide">
                    {modification
                      ? <>Modifié <time dateTime={modification.date} title={dateComplete(modification.date)}>{ilYA(modification.date)}</time> par {modification.identifiant ?? 'un compte supprimé'}</>
                      : 'Aucune modification au journal.'}
                  </p>
                )}
                <a className="bouton bouton-petit" href={`/oeuvres/${oeuvre.id}`} target="_blank" rel="noopener">
                  Voir sur le site <Icone nom="externe" taille={18} /><span className="visuellement-cache"> (nouvel onglet)</span>
                </a>
              </>
            )}
          </section>

          <section className="bo-carte bo-pile" aria-labelledby="titre-photo">
            <h2 id="titre-photo">Photo</h2>
            {avecPhoto ? <img className="bo-vignette" src={photo.montree} alt="" /> : <p className="admin-vide">Pas encore de photo.</p>}
            {photo.fichier && <p className="bo-info">Nouvelle photo, pas encore enregistrée.</p>}
            {avecPhoto && <p className="admin-aide">{credits.credit ? `Crédit : ${[credits.credit, credits.licence].filter(Boolean).join(', ')}` : 'Aucun crédit.'}</p>}
            {photo.aSignaler.map((t) => <p key={t} className="bo-attention"><Icone nom="alerte" taille={16} /> {t}</p>)}
            <button type="button" className="bouton bouton-petit" aria-haspopup="dialog" onClick={() => ouvrirPanneau()}>
              {avecPhoto ? 'Remplacer ou créditer' : 'Ajouter une photo'}
            </button>
          </section>

          <section className="bo-carte bo-pile" aria-labelledby="titre-qualite">
            <h2 id="titre-qualite">Qualité <span className="bo-score">{justes} / {qualite.length}</span></h2>
            <ul className="bo-qualite">
              {qualite.map((q) => (
                <li key={q.cle}>
                  <button type="button" className={q.juste ? 'juste' : 'manque'} onClick={q.aller}>
                    <Icone nom={q.juste ? 'coche' : 'alerte'} />
                    <span>{q.texte}</span>
                    <span className="visuellement-cache">{q.juste ? ' : fait' : ' : à corriger'}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <dialog
          ref={dialogue}
          data-panneau
          className="bo-panneau"
          aria-labelledby="titre-panneau-photo"
          onClose={() => setPanneau(false)}
          onKeyDown={(e) => {
            // Entrée referme le panneau : l'enregistrement reste un geste voulu.
            if (e.key !== 'Enter' || !e.target.matches('input:not([type=file])')) return;
            e.preventDefault();
            setPanneau(false);
          }}
        >
          <div className="bo-panneau-tete">
            <h2 id="titre-panneau-photo">Photo</h2>
            <button type="button" className="champ-fermer" aria-label="Fermer le panneau" onClick={() => setPanneau(false)}><Icone nom="fermer" /></button>
          </div>
          <div className="bo-panneau-corps">
            <ChampFichier photo={photo} name="photo.fichier" erreur={envoi.champs['photo.fichier']} onChoisir={() => envoi.oublier('photo.fichier')} />
            <Apercu photo={photo} element={apercue} alt={valeurs.alt} />
            {avecPhoto && description}
            <div className="admin-rang">
              <Texte libelle="Crédit (auteur)" {...credit('credit')} />
              <Texte libelle="Licence" aide={LICENCE_AIDE} {...credit('licence')} />
            </div>
            <Texte libelle="Source de la photo (adresse https)" inputMode="url" {...credit('source')} />
          </div>
          <div className="bo-panneau-pied">
            <p className="admin-aide">La photo s'enregistre avec la fiche.</p>
            <button type="button" className="bouton bouton-principal" onClick={() => setPanneau(false)}>Terminé</button>
          </div>
        </dialog>

        <BarreHaute envoi={envoi} modifie={modifie} creation={!oeuvre} enregistre={enregistre} libelle={oeuvre ? 'Enregistrer' : 'Créer l\'œuvre'} enCours={oeuvre ? undefined : 'Création…'} onAnnuler={annuler} />
      </form>

      {oeuvre && (
        <section ref={suppression.formulaire} className="bo-carte bo-danger" aria-labelledby="titre-danger">
          <h2 id="titre-danger">Zone de danger</h2>
          <Sommaire envoi={suppression} />
          <div className="bo-danger-ligne">
            <p>La fiche, ses votes et les liens qui mènent à elle disparaissent. Cela ne s'annule pas.</p>
            <Supprimer
              libelle="Supprimer cette œuvre"
              question={`Supprimer « ${oeuvre.titre} » ?`}
              consequence={consequence}
              aTaper={oeuvre.titre}
              onOuvrir={compter}
              onConfirmer={supprimer}
              enCours={suppression.enCours}
            />
          </div>
        </section>
      )}
    </>
  );
}
