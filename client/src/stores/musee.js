import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

// Contenu du musée, chargé une seule fois depuis l'API.
export const useMuseeStore = defineStore('musee', () => {
  const oeuvres = ref([]);
  const salles = ref([]);
  const recit = ref({ intro: [], fin: '' });
  const etat = ref('vide'); // vide | chargement | pret | erreur
  let promesse = null;

  function charger() {
    if (promesse) return promesse;
    etat.value = 'chargement';
    promesse = Promise.all([
      fetch('/api/oeuvres').then((r) => {
        if (!r.ok) throw new Error(r.statusText);
        return r.json();
      }),
      fetch('/api/salles').then((r) => {
        if (!r.ok) throw new Error(r.statusText);
        return r.json();
      }),
      fetch('/api/recit').then((r) => {
        if (!r.ok) throw new Error(r.statusText);
        return r.json();
      }),
    ])
      .then(([o, s, rc]) => {
        oeuvres.value = o;
        salles.value = s;
        recit.value = rc;
        etat.value = 'pret';
      })
      .catch(() => {
        etat.value = 'erreur';
        promesse = null;
      });
    return promesse;
  }

  const parId = computed(() => new Map(oeuvres.value.map((o) => [o.id, o])));
  const salleParId = computed(() => new Map(salles.value.map((s) => [s.id, s])));

  const oeuvre = (id) => parId.value.get(id);
  const salle = (id) => salleParId.value.get(id);
  const oeuvresDeSalle = (id) => oeuvres.value.filter((o) => o.salle === id);

  const visiteGuidee = computed(() =>
    oeuvres.value.filter((o) => o.visite).sort((a, b) => a.visite.ordre - b.visite.ordre),
  );

  return { oeuvres, salles, recit, etat, charger, oeuvre, salle, oeuvresDeSalle, visiteGuidee };
});

export const LIBELLES_TYPE = {
  reel: 'Réel',
  futur: 'Futur plausible',
  jamais: 'Jamais réalisé',
};

export const anneeTexte = (o) => (o.annee ? String(o.annee) : 'Jamais');
