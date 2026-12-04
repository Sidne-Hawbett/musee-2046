import { useState } from 'react';

// La boîte de réception du Voyageur (niveau « ingénierie sociale »). Les liens ne sont jamais
// cliquables : on montre leur texte, et leur vraie destination à la demande, comme au survol.
function Courriel({ c, i }) {
  const [destination, setDestination] = useState(false);
  return (
    <li>
      <article className="cyber-courriel" aria-labelledby={`courriel-${i}`}>
        <dl className="cyber-courriel-entete">
          <dt>De</dt>
          <dd>{c.de} <code>&lt;{c.adresse}&gt;</code></dd>
          <dt>Reçu</dt>
          <dd>{c.date}</dd>
        </dl>
        <h4 id={`courriel-${i}`}>{c.objet}</h4>
        <p>{c.corps}</p>
        {c.lien && (
          <div className="cyber-courriel-lien">
            <p><span className="discret">Lien dans le message : </span><span className="cyber-faux-lien">{c.lien.texte}</span></p>
            <button type="button" className="lien-bouton" aria-expanded={destination} onClick={() => setDestination(!destination)}>
              {destination ? 'Masquer la vraie destination' : 'Voir la vraie destination du lien'}
            </button>
            {destination && <p className="cyber-destination">Destination réelle : <code>{c.lien.cible}</code></p>}
          </div>
        )}
      </article>
    </li>
  );
}

export default function Courriels({ courriels }) {
  return (
    <section className="cyber-piece" aria-label="Boîte de réception du Voyageur">
      <p className="cyber-piece-titre">Boîte de réception · nuit du 13 au 14 janvier 2046</p>
      <ol className="cyber-courriels">
        {courriels.map((c, i) => <Courriel key={c.objet} c={c} i={i} />)}
      </ol>
    </section>
  );
}
