// L'espace admin (/admin) : réservé à la personne propriétaire. Aucun lien du site n'y mène,
// les moteurs de recherche sont priés de l'ignorer, et rien n'en est téléchargé avant qu'on y aille.
import { useCallback, useEffect, useState } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { appeler } from '../admin/api.js';
import { ContexteAdmin } from '../admin/contexte.js';
import { Coquille, EnTete } from '../admin/coquille.jsx';
import Compte from '../admin/Compte.jsx';
import Connexion from '../admin/Connexion.jsx';
import Tableau from '../admin/Tableau.jsx';
import Oeuvres from '../admin/Oeuvres.jsx';
import Oeuvre from '../admin/Oeuvre.jsx';
import { Epoque, Salle, Salles } from '../admin/Salles.jsx';
import Journal, { Squelette } from '../admin/Journal.jsx';
import { useMusee } from '../stores/musee.js';
import '../styles/admin.css';

function usePasDIndexation() {
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.append(meta);
    return () => meta.remove();
  }, []);
}

export default function Admin() {
  usePasDIndexation();
  const [session, setSession] = useState(null); // null : on ne sait pas encore ; false : aucune
  const [expiree, setExpiree] = useState(false);
  const [contenu, setContenu] = useState(null);
  const [version, setVersion] = useState(0);
  const [erreur, setErreur] = useState('');

  const auDeconnecte = useCallback(() => {
    setSession(false);
    setExpiree(true);
    setContenu(null);
  }, []);

  useEffect(() => {
    appeler('/moi').then((m) => setSession(m.identifiant)).catch((e) => (e.statut === 401 ? setSession(false) : setErreur(e.message)));
  }, []);

  useEffect(() => {
    if (!session) return;
    setErreur('');
    appeler('/contenu').then(setContenu).catch((e) => (e.statut === 401 ? auDeconnecte() : setErreur(e.message)));
  }, [session, auDeconnecte]);

  // Après une modification : l'espace admin et le site public relisent le contenu.
  const actualiser = useCallback(async () => {
    setContenu(await appeler('/contenu'));
    setVersion((v) => v + 1);
    await useMusee.getState().recharger();
  }, []);

  async function deconnecter() {
    try {
      await appeler('/deconnexion', 'POST');
    } catch (e) {
      if (e.statut !== 401) return setErreur(e.message);
    }
    setSession(false);
    setExpiree(false);
    return setContenu(null);
  }

  if (session === false) {
    return <Connexion expiree={expiree} onConnecte={(nom) => { setExpiree(false); setSession(nom); }} />;
  }

  if (!session || !contenu) {
    return (
      <main id="contenu" tabIndex={-1} className="admin bo bo-seul">
        <div className="bo-carte">
          <h1>Espace administrateur</h1>
          {erreur ? <p className="admin-erreur" role="alert">{erreur}</p> : <Squelette lignes={3} />}
        </div>
      </main>
    );
  }

  return (
    <ContexteAdmin.Provider value={{ contenu, version, actualiser, auDeconnecte, session, renommer: setSession }}>
      <Coquille session={session} onDeconnecter={deconnecter}>
        {erreur && <p className="admin-erreur" role="alert">{erreur}</p>}
        <Routes>
          <Route index element={<Tableau />} />
          <Route path="oeuvres" element={<Oeuvres />} />
          <Route path="oeuvres/nouvelle" element={<Oeuvre />} />
          <Route path="oeuvres/:id" element={<Oeuvre />} />
          <Route path="salles" element={<Salles />} />
          <Route path="salles/nouvelle" element={<Salle />} />
          <Route path="salles/:id" element={<Salle />} />
          <Route path="epoques/:id" element={<Epoque />} />
          <Route path="journal" element={<Journal />} />
          <Route path="compte" element={<Compte />} />
          <Route path="*" element={<><EnTete titre="Page introuvable" /><p><Link to="/admin">Retour au tableau de bord</Link></p></>} />
        </Routes>
      </Coquille>
    </ContexteAdmin.Provider>
  );
}
