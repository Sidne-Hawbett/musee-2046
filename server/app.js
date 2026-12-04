import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import oeuvresRouter from './routes/oeuvres.js';
import votesRouter from './routes/votes.js';
import routesAdmin from './routes/admin.js';
import cyber from './routes/cyber.js';
import { PHOTOS } from './photos.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '..', 'dist');

// L'application, sans l'écouter : les tests en démarrent une à part.
export function creerApp() {
  const app = express();

  // Derrière le proxy de Render ou Nginx : nécessaire pour que les limites visent la vraie IP.
  // Sans proxy devant l'application, mettre TRUST_PROXY=0.
  app.set('trust proxy', Number(process.env.TRUST_PROXY ?? 1));
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          // « blob: » : l'aperçu d'une photo choisie dans l'espace admin, avant l'envoi.
          'img-src': ["'self'", 'data:', 'blob:'],
          'connect-src': ["'self'"],
        },
      },
    }),
  );
  app.use(compression());

  // L'espace admin lit ses envois lui-même, avec ses propres limites, après vérification.
  app.use('/api/admin', routesAdmin());
  app.use(express.json({ limit: '1kb' }));

  app.use('/api', oeuvresRouter);
  app.use('/api/votes', votesRouter);
  app.use('/api/cyber', cyber); // défi AMAN Technologies : Cyber Escape Challenge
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
    app.use('/admin', (_req, res, next) => {
      res.set('X-Robots-Tag', 'noindex');
      next();
    });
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

  // Gestionnaire d'erreurs : pas de détail technique envoyé au visiteur. Un envoi refusé n'est
  // pas écrit dans le journal du serveur (il pourrait contenir un mot de passe).
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    const statut = err.status || 500;
    if (statut >= 500) console.error(err);
    const message = statut === 413 ? 'Envoi trop volumineux.' : statut < 500 ? 'Envoi illisible.' : 'Erreur du serveur';
    res.status(statut).json({ erreur: message });
  });

  return app;
}
