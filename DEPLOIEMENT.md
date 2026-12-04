# Déployer Musée 2046 sur un serveur (Nginx + Cloudflare)

Guide pour la personne qui héberge le site.

## Ce qu'il faut savoir

| | |
|---|---|
| Code | https://github.com/Sidne-Hawbett/musee-2046 (public), branche `main` |
| Type d'application | Une seule application Node.js (Express). Elle sert le site React compilé et l'API `/api/*` sur le même port. |
| Prérequis | Node.js **20 LTS**, git, nginx. Pour compiler SQLite si besoin : `build-essential` et `python3`. |
| Port | `3000` par défaut, modifiable avec la variable `PORT`. |
| Secrets / `.env` | **Aucun.** Pas de clé, pas de base externe. Un seul compte, l'admin, créé en ligne de commande (étape 2 bis). |
| Données | `server/data/musee.db` (SQLite, créé tout seul). **Il contient le contenu du musée**, les votes et le compte admin : **à sauvegarder**, avec les photos de `client/public/images/`. |
| Données personnelles | Aucune pour les visiteurs. Pour les limites (vote, essais de connexion), l'adresse IP est gardée en mémoire quelques minutes, jamais écrite sur disque. |
| Espace disque | Environ 35 Mo de photos, plus `node_modules`. |
| Inutile sur le serveur | Le dossier `contenu/` (il n'est pas dans le dépôt). |

## 1. Installer et compiler

```bash
# Node 20 LTS (exemple pour Debian/Ubuntu)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs git nginx build-essential python3

sudo useradd --system --create-home --shell /usr/sbin/nologin musee
sudo -u musee git clone https://github.com/Sidne-Hawbett/musee-2046.git /home/musee/app
cd /home/musee/app
sudo -u musee npm ci --include=dev    # Vite est en devDependencies : il en faut pour compiler
sudo -u musee npm run build           # produit dist/
```

## 2. Faire tourner l'application en service (systemd)

`/etc/systemd/system/musee-2046.service` :

```ini
[Unit]
Description=Musée 2046
After=network.target

[Service]
User=musee
WorkingDirectory=/home/musee/app
Environment=NODE_ENV=production
Environment=PORT=3000
ExecStart=/usr/bin/node server/index.js
Restart=always

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now musee-2046
curl http://127.0.0.1:3000/api/salles   # doit renvoyer du JSON
```

## 2 bis. Créer le compte admin

```bash
cd /home/musee/app
sudo -u musee npm run admin:creer          # identifiant puis mot de passe (12 caractères au moins)
sudo -u musee npm run admin:mot-de-passe   # pour le changer plus tard
```

La connexion se fait sur `https://musee.exemple.fr/admin`. En production (`NODE_ENV=production`)
le cookie de session n'est envoyé qu'en **HTTPS**.

## 3. Nginx (reverse proxy)

L'application compte **un vote par minute et par visiteur** à partir de l'IP du client.
Derrière Cloudflare puis Nginx, il faut donc qu'Nginx récupère la vraie IP
(`CF-Connecting-IP`) et ne transmette qu'elle. Sinon, tous les visiteurs partagent l'IP de
Cloudflare et un seul vote par minute passe pour tout le monde.

`/etc/nginx/conf.d/cloudflare-real-ip.conf` : une ligne `set_real_ip_from` par plage d'IP
publiée sur https://www.cloudflare.com/ips/ (IPv4 et IPv6), puis :

```nginx
set_real_ip_from 173.245.48.0/20;   # ... toutes les plages de cloudflare.com/ips
real_ip_header CF-Connecting-IP;
```

`/etc/nginx/sites-available/musee-2046` (remplacer `musee.exemple.fr`) :

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name musee.exemple.fr;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;   # nginx < 1.25 : retirer cette ligne et écrire « listen 443 ssl http2; »
    server_name musee.exemple.fr;

    # Certificat d'origine Cloudflare (voir étape 4)
    ssl_certificate     /etc/ssl/cloudflare/musee.pem;
    ssl_certificate_key /etc/ssl/cloudflare/musee.key;

    client_max_body_size 4k;   # l'API publique n'accepte que de très petits JSON

    # Espace admin : l'envoi d'une photo (3 Mo, soit 4 Mo une fois encodée) a besoin de place.
    location /api/admin/ {
        client_max_body_size 5m;
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $remote_addr;   # vraie IP, une seule (pas $proxy_add_x_forwarded_for)
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/musee-2046 /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

Les en-têtes de sécurité (CSP, HSTS…), la compression et le cache des fichiers sont déjà gérés
par l'application : inutile de les ajouter dans Nginx.

## 4. Cloudflare

1. **DNS** : un enregistrement `A` (et `AAAA` s'il y a une IPv6) pour le sous-domaine, pointant
   vers l'IP du serveur, **proxifié** (nuage orange).
2. **SSL/TLS** : mode **Full (strict)**. Créer un *Origin Certificate*
   (SSL/TLS → Origin Server) et l'installer aux chemins indiqués dans la config Nginx.
3. Activer **Always Use HTTPS**.
4. **Cache** : les réglages par défaut conviennent (Cloudflare ne garde pas le HTML et les
   réponses `/api/votes` sont marquées `no-store`). N'activez pas « Cache Everything » sur
   `/api/*`. Rocket Loader doit rester **désactivé**, car il entre en conflit avec la politique de
   sécurité du site.

## 5. Pare-feu

N'ouvrir que les ports 80/443 (idéalement seulement aux IP Cloudflare) et SSH. **Fermer le port
3000** de l'extérieur : l'application écoute sur toutes les interfaces.

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw deny 3000
sudo ufw enable
```

## 6. Vérifier

- `https://musee.exemple.fr` affiche l'accueil et le cadran du temps.
- `https://musee.exemple.fr/api/oeuvres` renvoie 111 œuvres.
- Une adresse interne comme `/frise` ou `/visite/espace`, rechargée dans le navigateur,
  s'affiche aussi (l'application renvoie elle-même `index.html`).
- Page « Coup de cœur » : un vote passe. Un second vote dans la minute est refusé **pour la
  même personne seulement**, ce qui confirme que la vraie IP arrive bien.

## 7. Mettre à jour

```bash
cd /home/musee/app
sudo -u musee git pull
sudo -u musee npm ci --include=dev
sudo -u musee npm run build
sudo systemctl restart musee-2046
```

La mise à jour garde la base : un contenu nouveau arrivé par git (`server/data/*.json`) n'y
entre qu'avec `sudo -u musee npm run contenu -- --reinitialiser`, **qui efface les
modifications faites dans l'espace admin**.

Les photos envoyées par l'admin modifient des fichiers de `client/public/images/` : si
`git pull` refuse pour cette raison, sauvegarder ces fichiers avant de choisir lesquels garder.

## 8. Sauvegarder

À copier régulièrement, service arrêté (ou avec `sqlite3 musee.db ".backup copie.db"`) :

- `server/data/musee.db` (et ses fichiers `-wal` / `-shm` éventuels) : contenu, votes, compte admin ;
- `client/public/images/` : les photos, y compris celles envoyées par l'admin.
