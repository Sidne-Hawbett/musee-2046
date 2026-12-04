import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import oeuvresRouter from './routes/oeuvres.js';
import votesRouter from './routes/votes.js';
import cyber from './routes/cyber.js';
import { PHOTOS } from './photos.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '..', 'dist');
const PORT = process.env.PORT || 3000;

const app = express();

// Derrière le proxy de Render : nécessaire pour que la limite de vote vise la vraie IP.
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'img-src': ["'self'", 'data:'],
        'connect-src': ["'self'"],
      },
    },
  }),
);
app.use(compression());
app.use(express.json({ limit: '1kb' }));

app.use('/api', oeuvresRouter);
app.use('/api/votes', votesRouter);
app.use('/api/cyber', cyber);
app.use('/api', (_req, res) => res.status(404).json({ erreur: 'Ressource introuvable' }));

// Photos des œuvres, lues directement dans le dossier source : remplacer un fichier suffit,
// sans recompiler. Le navigateur revalide à chaque fois ; une photo absente répond 404.
app.use('/images', express.static(PHOTOS, { maxAge: 0 }));
app.use('/images', (_req, res) => res.status(404).end());

if (existsSync(DIST)) {
  // Fichiers avec empreinte (assets/) : cache long. index.html : jamais en cache.
  app.use(
    '/assets',
    express.static(path.join(DIST, 'assets'), { immutable: true, maxAge: '1y' }),
  );
  app.use(express.static(DIST, { index: false, maxAge: '1h' }));
  // Application monopage : toute autre URL renvoie index.html (React Router gère la suite).
  app.get('*', (_req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.sendFile(path.join(DIST, 'index.html'));
  });
} else {
  app.get('/', (_req, res) =>
    res.type('text').send('Interface non compilée : lancez « npm run build » puis « npm start ».'),
  );
}

// Gestionnaire d'erreurs : pas de détail technique envoyé au visiteur.
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ erreur: 'Erreur du serveur' });
});

app.listen(PORT, () => {
  console.log(`Musée 2046 ouvert sur http://localhost:${PORT}`);
});
