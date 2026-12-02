import { useEffect } from 'react';

// Titre du document : « X · Musée 2046 ».
export function useTitre(titre) {
  useEffect(() => {
    document.title = `${titre} · Musée 2046`;
  }, [titre]);
}
