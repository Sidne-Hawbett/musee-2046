# Photos de fond des époques

Une photo par époque, nommée d'après son identifiant : `2006-2015.jpg`, `2016-2026.jpg`,
`2027-2036.jpg`, `2037-2046.jpg`, `hors-du-temps.jpg` (`origines.jpg` servira quand cette
époque sera ajoutée à `epoques.json`). Format paysage conseillé, quelques centaines de Ko.

- **Ajouter ou remplacer** : déposer un fichier de ce nom, puis recharger la page. Ni
  compilation ni redémarrage.
- **Retirer** : supprimer le fichier ; le musée revient à la couleur de l'époque.
- **Créditer** : renseigner `image` dans `server/data/epoques.json`, puis relancer le serveur :

```json
"image": { "credit": "Auteur", "licence": "CC BY-SA 4.0", "source": "https://…" }
```

Seules les photos **libres de droits et créditées** sont admises. La photo est décorative et
passe sous un voile ; le thème « Contraste » la retire.
