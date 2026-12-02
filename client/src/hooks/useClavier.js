import { create } from 'zustand';

// Dès la première tabulation, on considère que le visiteur navigue au clavier.
const useMarque = create(() => ({ clavier: false }));

window.addEventListener('keydown', (e) => {
  if (e.key === 'Tab' && !useMarque.getState().clavier) useMarque.setState({ clavier: true });
}, true);

export const useClavier = () => useMarque((s) => s.clavier);
