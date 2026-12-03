# Audit de l'espace admin (avant la refonte)

Captures `avant-*-1366.jpg` et `avant-*-375.jpg`, prises sur le code du commit `0a6c561`, avec une
copie de la base (comptes, sessions et journal effacés dans la copie) et un compte jetable.

Mesures automatiques sur toutes les pages : aucun débordement horizontal, aucun texte sous 14 px,
aucune cible sous 44 px, aucune erreur de console. Les problèmes sont d'organisation et de retour.

## Toutes les pages

- Navigation en onglets sous un gros titre « Espace admin » répété : environ 250 px perdus avant le
  contenu (plus de 350 px à 375 px, où les boutons et les onglets passent sur trois lignes).
- « Mon compte » et « Se déconnecter » sont à part du menu ; aucun lien « Voir le site » dans l'admin.
- Pas de fil d'Ariane : seulement un lien « ← » selon les pages.
- Aucun avertissement avant de quitter une fiche modifiée ; pas de raccourci d'enregistrement.
- Les réussites s'affichent près du bouton, parfois hors de l'écran.

## Connexion

- Pas de moyen d'afficher le mot de passe (réglé en partie 1).

## Tableau de bord

- Ne montre que le nombre d'œuvres par salle : rien par époque, rien à compléter.
- Le journal affiche des identifiants techniques (« œuvre modifiée : smartphone ») sans lien.

## Liste des œuvres

- 111 lignes d'un coup (6 700 px à 1366 px, 9 700 px à 375 px), sans pagination.
- Ni vignette, ni époque, ni état (photo manquante, texte trop long).
- Pas de tri ; seul le titre est cliquable, pas la ligne.
- Une recherche sans résultat laisse un tableau vide, sans moyen d'effacer les filtres.
- À 375 px, quatre filtres empilés repoussent la liste sous l'écran.

## Fiche d'une œuvre (modification et création)

- Une colonne de douze champs sans sections, hors « Sources » ; 2 500 px à 1366 px, 4 000 px à 375 px.
- « Enregistrer » est tout en bas : loin pendant la saisie, et rien n'indique une modification en cours.
- Aucune limite de longueur visible (texte 70 mots, facile 40, origine 40, souvenir 30).
- Les zones de texte coupent le contenu à 375 px (barre de défilement interne).
- Une seule erreur à la fois est visible ; pas de résumé en tête.
- Deux champs décrivent la même image (fiche et photo).
- La confirmation de suppression ne chiffre pas les conséquences (votes, liens).

## Photo (œuvre, salle, époque)

- Champ fichier natif du navigateur, sans glisser-déposer.
- L'aperçu ne ressemble pas au site (ni la carte, ni le cadre de la visite).
- Ni poids ni dimensions ; aucune alerte avant l'envoi, sauf au-delà de 3 Mo à l'enregistrement.
- À 1366 px, l'adresse de la source est tronquée dans la colonne étroite.

## Salles et époques

- Deux listes sans image ni couleur ; l'état « avec photo » est un simple texte gris.
- Les titres des deux colonnes ne sont pas alignés.

## Fiche d'une salle

- Mêmes problèmes que la fiche d'œuvre (pas de sections, enregistrement en bas, pas d'alerte).
- La couleur se saisit en code, sans aperçu.

## Mon compte

- Deux cartes, deux champs « Mot de passe actuel », bouton « Afficher » hors du champ, bouton
  inactif pâle sans explication (réglé en partie 1).
