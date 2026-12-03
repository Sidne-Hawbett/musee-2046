import { useEffect, useRef, useState } from 'react';
import { useMusee } from '../stores/musee.js';
import { anneesTexte, useEpoque } from '../stores/epoque.js';
import { ambianceActive, useReglages } from '../stores/reglages.js';
import Symbole from './Symbole.jsx';

const DUREE = 2400; // ms, fondu compris (styles/ambiance.css)

/*
 * Carte d'entrée dans une époque : son nom, ses années, son accroche et un chiffre.
 * Elle paraît quand on règle le cadran sur une autre époque, ou quand on ouvre la page d'une
 * œuvre d'une autre époque ; un clic ou une touche la passe.
 */
export default function CarteEpoque() {
  const dial = useEpoque((s) => s.id);
  const vue = useEpoque((s) => s.vue);
  const version = useEpoque((s) => s.version);
  const enVisite = useEpoque((s) => Boolean(s.visite));
  const active = useReglages(ambianceActive);
  const affichee = vue ?? dial;
  const [carte, setCarte] = useState(null); // { id, n }
  const epoque = useMusee((s) => s.epoques.find((e) => e.id === carte?.id));
  const derniere = useRef(affichee);
  const versionVue = useRef(version);
  const numero = useRef(0);

  useEffect(() => {
    const auCadran = versionVue.current !== version;
    versionVue.current = version;
    // En quittant une œuvre, on revient sans bruit à l'époque du cadran.
    // Dans la visite, passer d'une œuvre à l'autre ne rejoue pas la carte : elle est réservée
    // aux choix faits sur le cadran.
    if (!auCadran && (!vue || enVisite)) {
      derniere.current = affichee;
      return;
    }
    if (affichee === derniere.current) return;
    derniere.current = affichee;
    numero.current += 1;
    setCarte({ id: affichee, n: numero.current });
  }, [affichee, vue, dial, version, enVisite]);

  useEffect(() => {
    if (!carte) return undefined;
    const passer = () => setCarte(null);
    const t = setTimeout(passer, DUREE);
    window.addEventListener('keydown', passer, true);
    window.addEventListener('pointerdown', passer, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', passer, true);
      window.removeEventListener('pointerdown', passer, true);
    };
  }, [carte]);

  const chiffre = epoque?.chiffres?.[0];

  // La zone annoncée reste en place ; seule la carte va et vient.
  return (
    <div className="carte-epoque-zone" aria-live="polite" aria-atomic="true">
      {active && carte && epoque && (
        <div className="carte-epoque" key={carte.n} data-ere={epoque.id}>
          <Symbole taille={40} />
          <p className="carte-epoque-annees">{anneesTexte(epoque)}</p>
          <p className="carte-epoque-nom">{epoque.nom}</p>
          <p className="carte-epoque-accroche">{epoque.accroche}</p>
          {chiffre && (
            <p className="carte-epoque-chiffre">
              <strong>{chiffre.valeur}</strong>
              <span>{chiffre.legende}{chiffre.mention ? ` (${chiffre.mention})` : ''}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
