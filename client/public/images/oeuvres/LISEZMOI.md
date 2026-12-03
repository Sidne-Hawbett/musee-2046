# Photos des œuvres

Une photo par œuvre, nommée d'après son identifiant : `<id>.jpg` (format 4/3 conseillé, le
cadre recadre sinon).

- Pour **remplacer** une photo : déposer un fichier du même nom, puis recharger la page.
- Pour **ajouter** une photo : déposer le fichier, puis renseigner le champ `image` de l'œuvre
  dans `server/data/oeuvres.json` et relancer le serveur :

```json
"image": {
  "fichier": "<id>.jpg",
  "alt": "Description de la photo",
  "credit": "Auteur",
  "licence": "CC BY-SA 4.0",
  "source": "https://…"
}
```

- Pour **importer** les photos préparées dans `contenu/` : `npm run contenu` (une photo remplacée
  à la main est conservée). `"cadrage": "50% 0%"` dans `image` déplace le recadrage.

Seules les photos **libres de droits et créditées** sont admises. Sans champ `image`, ou si le
fichier manque, le musée affiche une tuile unie avec l'année.
