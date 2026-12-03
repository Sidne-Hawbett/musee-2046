import { createContext, useContext } from 'react';

// Partagé par les pages de l'espace admin : le contenu, son rechargement, la session.
export const ContexteAdmin = createContext(null);
export const useAdmin = () => useContext(ContexteAdmin);
