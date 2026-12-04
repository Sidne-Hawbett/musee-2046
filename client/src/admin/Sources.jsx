// Les sources d'une fiche, une ligne chacune : on les réordonne en les glissant ou avec les
// flèches ; une ligne retirée se rattrape pendant cinq secondes.
import { useEffect, useRef, useState } from 'react';
import Icone from '../components/Icone.jsx';
import { Section, Texte } from './formulaire.jsx';
import { useCoquille } from './coquille.jsx';

export const MAX_SOURCES = 10;
let dernierNumero = 0;
export const nouvelleSource = (s = { titre: '', url: '' }) => ({ k: (dernierNumero += 1), titre: s.titre, url: s.url });

// « changer(f) » : f reçoit la liste et rend la nouvelle.
export default function Sources({ liste, changer, envoi }) {
  const coquille = useCoquille();
  const lignes = useRef(null);
  const ajouter = useRef(null);
  const [glissee, setGlissee] = useState(null); // numéro de la ligne saisie à la souris
  const [annonce, setAnnonce] = useState('');
  const aViser = useRef(null); // [sélecteur dans la liste] après le prochain rendu

  useEffect(() => {
    if (aViser.current === null) return;
    const cible = aViser.current ? lignes.current?.querySelector(aViser.current) : ajouter.current;
    cible?.focus();
    aViser.current = null;
  });

  const champ = (s, i, cle) => ({
    name: `sources.${i}.${cle}`,
    valeur: s[cle],
    erreur: envoi.champs[`sources.${i}.${cle}`],
    onValeur: (v) => {
      changer((l) => l.map((x) => (x.k === s.k ? { ...x, [cle]: v } : x)));
      envoi.oublier(`sources.${i}.${cle}`, 'sources');
    },
  });

  const deplacer = (de, vers) => changer((l) => {
    if (vers < 0 || vers >= l.length || de === vers) return l;
    const suite = [...l];
    suite.splice(vers, 0, ...suite.splice(de, 1));
    return suite;
  });

  function fleche(s, i, pas) {
    const vers = i + pas;
    if (vers < 0 || vers >= liste.length) return;
    deplacer(i, vers);
    // En bout de liste, le bouton utilisé devient inactif : le focus passe à son voisin.
    let sens = pas < 0 ? 'monter' : 'descendre';
    if (vers === 0) sens = 'descendre';
    if (vers === liste.length - 1) sens = 'monter';
    aViser.current = `[data-source="${s.k}"] [data-sens="${sens}"]`;
    setAnnonce(`Source déplacée en position ${vers + 1} sur ${liste.length}.`);
  }

  function retirer(s, i) {
    changer((l) => l.filter((x) => x.k !== s.k));
    envoi.oublier('sources', `sources.${i}.titre`, `sources.${i}.url`);
    const suivante = liste[i + 1] ?? liste[i - 1];
    aViser.current = suivante ? `[data-source="${suivante.k}"] [data-retirer]` : '';
    if (!s.titre && !s.url) return;
    coquille.annoncer('Source retirée.', {
      duree: 5000,
      action: {
        libelle: 'Annuler',
        faire: () => changer((l) => (l.some((x) => x.k === s.k) ? l : [...l.slice(0, i), s, ...l.slice(i)])),
      },
    });
  }

  return (
    <Section titre="Sources">
      {envoi.champs.sources && <p className="admin-erreur-champ" id="erreur-sources">{envoi.champs.sources}</p>}
      {liste.length > 0 && (
        <>
          <p className="bo-sources-tete" aria-hidden="true"><span>Titre</span><span>Adresse</span></p>
          <ol ref={lignes} className="bo-sources">
            {liste.map((s, i) => (
              <li
                key={s.k}
                data-source={s.k}
                draggable={glissee === s.k}
                className={glissee === s.k ? 'glissee' : undefined}
                onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); }}
                onDragEnter={() => { if (glissee !== null && glissee !== s.k) deplacer(liste.findIndex((x) => x.k === glissee), i); }}
                onDragOver={(e) => glissee !== null && e.preventDefault()}
                onDrop={(e) => e.preventDefault()}
                onDragEnd={() => setGlissee(null)}
              >
                <span className="bo-poignee" aria-hidden="true" title="Glisser pour déplacer" onPointerDown={() => setGlissee(s.k)} onPointerUp={() => setGlissee(null)}>
                  <Icone nom="poignee" />
                </span>
                <Texte
                  libelle={`Titre de la source ${i + 1}`}
                  placeholder="Titre de la source"
                  {...champ(s, i, 'titre')}
                  {...(envoi.champs.sources && i === 0 ? { 'aria-invalid': true, 'aria-describedby': 'erreur-sources' } : {})}
                />
                <Texte libelle={`Adresse de la source ${i + 1}`} placeholder="https://…" inputMode="url" {...champ(s, i, 'url')} />
                <span className="bo-source-actions">
                  <button type="button" className="bo-icone" data-sens="monter" aria-label={`Monter la source ${i + 1}`} aria-disabled={i === 0} onClick={() => fleche(s, i, -1)}><Icone nom="monter" /></button>
                  <button type="button" className="bo-icone" data-sens="descendre" aria-label={`Descendre la source ${i + 1}`} aria-disabled={i === liste.length - 1} onClick={() => fleche(s, i, 1)}><Icone nom="descendre" /></button>
                  <button type="button" className="bo-icone danger" data-retirer aria-label={`Retirer la source ${i + 1}`} onClick={() => retirer(s, i)}><Icone nom="poubelle" /></button>
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
      <button
        ref={ajouter}
        type="button"
        className="bouton bouton-petit"
        disabled={liste.length >= MAX_SOURCES}
        onClick={() => {
          const s = nouvelleSource();
          changer((l) => [...l, s]);
          aViser.current = `[data-source="${s.k}"] input`;
        }}
      >
        + Ajouter une source
      </button>
      <p className="visuellement-cache" role="status">{annonce}</p>
    </Section>
  );
}
