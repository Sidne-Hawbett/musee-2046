import { creerApp } from './app.js';

const PORT = process.env.PORT || 3000;

creerApp().listen(PORT, () => {
  console.log(`Musée 2046 ouvert sur http://localhost:${PORT}`);
});
