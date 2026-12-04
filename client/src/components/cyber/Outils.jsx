import { useEffect, useId, useMemo, useState } from 'react';

// Boîte à outils de l'analyste : de vrais outils, qui tournent entièrement dans le navigateur.
// Ils aident à résoudre l'énigme sans installer de logiciel ; aucun ne connaît la réponse.

const normaliser = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

export function dechiffrerVigenere(texte, cle) {
  const decalages = normaliser(cle).replace(/[^A-Z]/g, '').split('').map((c) => c.charCodeAt(0) - 65);
  if (!decalages.length) return normaliser(texte);
  let i = 0;
  return normaliser(texte).replace(/[A-Z]/g, (c) => {
    const d = decalages[i++ % decalages.length];
    return String.fromCharCode(((c.charCodeAt(0) - 65 - d + 26) % 26) + 65);
  });
}

function OutilVigenere({ message = '' }) {
  const id = useId();
  const [texte, setTexte] = useState(message);
  const [cle, setCle] = useState('');
  const resultat = useMemo(() => (cle.trim() ? dechiffrerVigenere(texte, cle) : ''), [texte, cle]);
  return (
    <div className="cyber-outil">
      <h4>Déchiffreur de Vigenère</h4>
      <div className="cyber-outil-champs">
        <div className="champ">
          <label htmlFor={`${id}-texte`}>Texte chiffré</label>
          <textarea id={`${id}-texte`} rows={3} value={texte} onChange={(e) => setTexte(e.target.value)} spellCheck={false} />
        </div>
        <div className="champ">
          <label htmlFor={`${id}-cle`}>Clé</label>
          <input id={`${id}-cle`} type="text" value={cle} onChange={(e) => setCle(e.target.value)} autoComplete="off" spellCheck={false} maxLength={40} />
        </div>
      </div>
      <p className="cyber-outil-sortie" aria-live="polite">
        <span className="visuellement-cache">Texte déchiffré : </span>
        {resultat || <span className="discret">Le texte déchiffré s'affichera ici dès que vous tapez une clé.</span>}
      </p>
    </div>
  );
}

function OutilJournal({ fichier }) {
  const id = useId();
  const [lignes, setLignes] = useState(null);
  const [filtre, setFiltre] = useState('');
  const [comptage, setComptage] = useState(false);

  useEffect(() => {
    let actif = true;
    fetch(fichier).then((r) => r.text()).then((t) => { if (actif) setLignes(t.trim().split('\n')); }).catch(() => setLignes([]));
    return () => { actif = false; };
  }, [fichier]);

  const visibles = useMemo(() => (lignes || []).filter((l) => !filtre || l.toLowerCase().includes(filtre.toLowerCase())), [lignes, filtre]);
  const parIp = useMemo(() => {
    const c = new Map();
    visibles.forEach((l) => { const ip = l.split(' ')[0]; c.set(ip, (c.get(ip) || 0) + 1); });
    return [...c].sort((a, b) => b[1] - a[1]);
  }, [visibles]);

  return (
    <div className="cyber-outil">
      <h4>Analyseur de journal</h4>
      <div className="champ">
        <label htmlFor={`${id}-filtre`}>Filtrer les lignes (adresse IP, chemin, code…)</label>
        <input id={`${id}-filtre`} type="search" value={filtre} onChange={(e) => setFiltre(e.target.value)} placeholder="Ex. : /api/billets/" autoComplete="off" />
      </div>
      <p className="discret" aria-live="polite">{lignes ? `${visibles.length} ligne${visibles.length > 1 ? 's' : ''} sur ${lignes.length}` : 'Chargement du journal…'}</p>
      {/* Zone défilante atteignable au clavier */}
      <pre className="cyber-journal" tabIndex={0} aria-label="Lignes du journal d'accès">{visibles.join('\n')}</pre>
      <button type="button" className="bouton bouton-petit" aria-expanded={comptage} onClick={() => setComptage(!comptage)}>
        {comptage ? 'Masquer le comptage' : 'Compter les requêtes par adresse IP'}
      </button>
      {comptage && (
        <table className="cyber-table">
          <caption className="visuellement-cache">Nombre de requêtes par adresse IP, pour les lignes filtrées</caption>
          <thead><tr><th scope="col">Adresse IP</th><th scope="col">Requêtes</th></tr></thead>
          <tbody>{parIp.map(([ip, nb]) => <tr key={ip}><td><code>{ip}</code></td><td>{nb}</td></tr>)}</tbody>
        </table>
      )}
    </div>
  );
}

export default function BoiteAOutils({ niveau }) {
  const fichier = niveau.ressources?.find((r) => r.fichier)?.fichier;
  const [ouverte, setOuverte] = useState(false);
  const id = useId();
  if (!niveau.outil) return null;
  return (
    <section className="cyber-boite" aria-labelledby={`${id}-titre`}>
      <h3 id={`${id}-titre`} className="cyber-boite-titre">
        <button type="button" aria-expanded={ouverte} aria-controls={`${id}-contenu`} onClick={() => setOuverte(!ouverte)}>
          <span aria-hidden="true" className="cyber-boite-signe">{ouverte ? '−' : '+'}</span>
          Boîte à outils de l'analyste
        </button>
      </h3>
      <div id={`${id}-contenu`} hidden={!ouverte}>
        <p className="discret">Tout s'exécute dans votre navigateur : rien n'est envoyé au musée.</p>
        {niveau.outil === 'vigenere' && <OutilVigenere message={niveau.message} />}
        {niveau.outil === 'journal' && <OutilJournal fichier={fichier} />}
      </div>
    </section>
  );
}
