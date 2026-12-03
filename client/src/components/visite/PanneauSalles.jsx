import { Link } from 'react-router-dom';
import { oeuvresDeSalle, useMusee } from '../../stores/musee.js';
import { useMemoire } from '../../stores/memoire.js';
import Panneau from '../Panneau.jsx';
import { OeuvreRiche, SalleRiche } from '../ElementRiche.jsx';
import Icone from '../Icone.jsx';

const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

// « Salles », dans la visite : les salles avec leur progression, puis les œuvres de la salle.
export default function PanneauSalles({ ouvert, onFermer, salle, oeuvres, index, interactive, onChoisir }) {
  const salles = useMusee((s) => s.salles);
  const toutes = useMusee((s) => s.oeuvres);
  const visitees = useMemoire((s) => s.visitees);

  return (
    <Panneau ouvert={ouvert} onFermer={onFermer} titre="Salles" className="panneau-salles">
      <nav aria-label="Salles de la visite">
        <ul className="liste-riche">
          {salles.map((s, i) => {
            const liste = oeuvresDeSalle(toutes, s.id);
            const restaurees = liste.filter((o) => visitees.has(o.id)).length;
            const ici = s.id === salle.id;
            return (
              <li key={s.id}>
                <SalleRiche
                  comme={Link}
                  to={`/visite/${s.id}`}
                  replace
                  salle={s}
                  numero={i + 1}
                  meta={`${pluriel(liste.length, 'œuvre')} · ${pluriel(restaurees, 'restaurée')}`}
                  progres={liste.length ? restaurees / liste.length : 0}
                  courant={ici}
                  mention={ici ? 'Vous êtes ici' : undefined}
                  aria-current={ici ? 'true' : undefined}
                  onClick={onFermer}
                />
              </li>
            );
          })}
        </ul>
      </nav>

      <section className="panneau-bloc" aria-labelledby="titre-aller">
        <h3 id="titre-aller">Aller à une œuvre de la salle</h3>
        <ul className="liste-riche">
          {oeuvres.map((o, i) => (
            <li key={o.id}>
              <OeuvreRiche
                comme="button"
                type="button"
                oeuvre={o}
                courant={index === i + 1}
                aria-current={index === i + 1 ? 'true' : undefined}
                disabled={!interactive(i + 1)}
                onClick={() => {
                  onFermer();
                  onChoisir(i + 1);
                }}
              />
            </li>
          ))}
        </ul>
      </section>

      <Link to={`/salles/${salle.id}`} className="lien-fleche">
        Version texte de la salle <Icone nom="fleche" taille={18} />
      </Link>
    </Panneau>
  );
}
