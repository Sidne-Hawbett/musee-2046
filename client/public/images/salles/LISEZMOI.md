# Décors des salles (facultatifs)

Une photo par salle, nommée d'après son identifiant (`climat.jpg`, `sante.jpg`…, voir
`server/data/salles.json`). Elle apparaît dans l'en-tête de la page de la salle et derrière
la baie d'entrée dans la visite.

- **Ajouter ou remplacer** : déposer un fichier de ce nom, puis recharger la page.
- **Retirer** : supprimer le fichier.
- **Créditer** : renseigner `image` dans `server/data/salles.json`, puis relancer le serveur :

```json
"image": { "credit": "Auteur", "licence": "CC BY-SA 4.0", "source": "https://…" }
```

Seules les photos **libres de droits et créditées** sont admises.
