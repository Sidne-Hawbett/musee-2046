import { useCyber } from '../../stores/cyber.js';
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

// Lit la structure d'un JPEG : ses segments, et surtout ses commentaires (segment COM, 0xFFFE).
export function analyserJpeg(octets) {
  if (octets[0] !== 0xff || octets[1] !== 0xd8) return { erreur: 'Ce fichier n\'est pas un JPEG.' };
  const NOMS = { 0xe0: 'APP0 (JFIF)', 0xe1: 'APP1 (EXIF ou XMP)', 0xe2: 'APP2 (profil de couleur)', 0xed: 'APP13 (IPTC)', 0xfe: 'COM (commentaire)', 0xdb: 'DQT (quantification)', 0xc0: 'SOF0 (dimensions)', 0xc2: 'SOF2 (dimensions)', 0xc4: 'DHT (Huffman)' };
  const segments = [];
  const commentaires = [];
  let i = 2;
  while (i + 4 <= octets.length && octets[i] === 0xff) {
    const marqueur = octets[i + 1];
    if (marqueur === 0xda) { segments.push({ nom: 'SOS (début de l\'image)', taille: null }); break; }
    const longueur = (octets[i + 2] << 8) | octets[i + 3];
    if (longueur < 2) break;
    const contenu = octets.subarray(i + 4, i + 2 + longueur);
    if (marqueur === 0xfe) commentaires.push(new TextDecoder('latin1').decode(contenu));
    segments.push({ nom: NOMS[marqueur] || `0xFF${marqueur.toString(16).toUpperCase()}`, taille: longueur });
    i += 2 + longueur;
  }
  return { segments, commentaires };
}

function OutilFichier({ fichier }) {
  const id = useId();
  const [analyse, setAnalyse] = useState(null);
  const [nom, setNom] = useState('');
  const [b64, setB64] = useState('');

  const lire = (tampon, etiquette) => { setNom(etiquette); setAnalyse(analyserJpeg(new Uint8Array(tampon))); };
  const analyserPhoto = async () => {
    try {
      lire(await (await fetch(fichier)).arrayBuffer(), 'la photo du coffre');
    } catch {
      setAnalyse({ erreur: 'Impossible de charger la photo.' });
    }
  };
  const analyserLocal = (e) => {
    const f = e.target.files?.[0];
    if (f) f.arrayBuffer().then((t) => lire(t, f.name));
  };

  let decode = '';
  let erreurB64 = false;
  if (b64.trim()) {
    try {
      decode = new TextDecoder().decode(Uint8Array.from(atob(b64.trim()), (c) => c.charCodeAt(0)));
    } catch {
      erreurB64 = true;
    }
  }

  return (
    <div className="cyber-outil">
      <h4>Inspecteur de fichier JPEG</h4>
      <div className="actions">
        {fichier && <button type="button" className="bouton bouton-petit" onClick={analyserPhoto}>Analyser la photo du coffre</button>}
        <span className="champ cyber-fichier">
          <label htmlFor={`${id}-fichier`}>ou un fichier de votre appareil (analysé ici, jamais envoyé)</label>
          <input id={`${id}-fichier`} type="file" accept="image/jpeg,.jpg,.jpeg" onChange={analyserLocal} />
        </span>
      </div>
      <div aria-live="polite">
        {analyse?.erreur && <p className="cyber-retour-echec">{analyse.erreur}</p>}
        {analyse?.segments && (
          <>
            <p className="discret">Structure de {nom} : {analyse.segments.length} segments lus avant l'image.</p>
            <table className="cyber-table">
              <caption className="visuellement-cache">Segments du fichier</caption>
              <thead><tr><th scope="col">Segment</th><th scope="col">Taille (octets)</th></tr></thead>
              <tbody>
                {analyse.segments.map((s, i) => <tr key={`${s.nom}-${i}`}><td>{s.nom}</td><td>{s.taille ?? '—'}</td></tr>)}
              </tbody>
            </table>
            <p className="cyber-outil-sortie">
              {analyse.commentaires.length
                ? <>Commentaire trouvé : <code>{analyse.commentaires.join(' / ')}</code></>
                : 'Aucun commentaire (segment COM) dans ce fichier.'}
            </p>
          </>
        )}
      </div>

      <h4>Décodeur Base64</h4>
      <div className="champ">
        <label htmlFor={`${id}-b64`}>Texte en Base64</label>
        <input id={`${id}-b64`} type="text" value={b64} onChange={(e) => setB64(e.target.value)} autoComplete="off" spellCheck={false} maxLength={400} />
      </div>
      <p className="cyber-outil-sortie" aria-live="polite">
        {erreurB64 && <span className="cyber-retour-echec">Ce texte n'est pas du Base64 valide.</span>}
        {decode && <><span className="visuellement-cache">Texte décodé : </span>{decode}</>}
        {!b64.trim() && <span className="discret">Le texte décodé s'affichera ici.</span>}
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

// Coffre final : les morceaux de signature retrouvés, dans l'ordre des coffres.
function OutilFragments() {
  const dossiers = useCyber((s) => s.dossiers);
  const pieces = [1, 2, 3, 4].map((n) => ({ n, piece: dossiers[n]?.fragment?.piece }));
  return (
    <div className="cyber-outil">
      <h4>Les morceaux de la signature</h4>
      <ol className="cyber-fragments">
        {pieces.map(({ n, piece }) => (
          <li key={n} className={piece ? 'est-trouve' : undefined}>
            <span className="cyber-fragment-coffre">Coffre {n}</span>
            <span className="cyber-fragment-piece">{piece ?? '?'}</span>
          </li>
        ))}
      </ol>
      {pieces.some((p) => !p.piece) && (
        <p className="discret">Un morceau manque : il a été perdu avec la progression. Recommencez la mission pour le retrouver.</p>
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
        {niveau.outil === 'fichier' && <OutilFichier fichier={fichier} />}
        {niveau.outil === 'journal' && <OutilJournal fichier={fichier} />}
        {niveau.outil === 'fragments' && <OutilFragments />}
      </div>
    </section>
  );
}
