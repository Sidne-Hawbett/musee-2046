import { useTitre } from '../hooks/useTitre.js';

export default function Accessibilite() {
  useTitre("Déclaration d'accessibilité");
  return (
    <div className="conteneur page etroit prose">
      <h1>Déclaration d'accessibilité</h1>
      <p className="chapeau">
        Le Musée 2046 vise le niveau AA des WCAG 2.1 (équivalent du RGAA). Il est{' '}
        <strong>partiellement conforme</strong> : voici ce qui l'est, et ce qui ne l'est pas encore.
      </p>

      <section aria-labelledby="ok">
        <h2 id="ok">Ce qui est en place</h2>
        <ul>
          <li>Structure sémantique : titres hiérarchisés, repères (en-tête, navigation, contenu, pied de page), langue déclarée.</li>
          <li>Navigation complète au clavier, lien d'évitement, focus toujours visible, pas de piège au clavier.</li>
          <li>Contrastes de texte d'au moins 4,5:1 dans les thèmes clair, sombre et contraste élevé.</li>
          <li>Panneau de réglages : taille du texte jusqu'à 175 %, trois thèmes de couleurs, police lisible, interlignes élargis, animations réduites.</li>
          <li>Respect des réglages système (mouvement réduit, contraste renforcé) ; le thème sombre se choisit dans les réglages.</li>
          <li>Illustrations décrites par un texte alternatif ; informations jamais transmises par la couleur seule.</li>
          <li>Lecture à voix haute des fiches (synthèse vocale du navigateur) et mode « facile à lire ».</li>
          <li>L'effet « souvenirs qui s'effacent » ne touche jamais le texte, et se coupe dans les réglages, en contraste élevé et avec les animations réduites.</li>
          <li>L'ambiance des époques (photos teintées, cadres, décors, carte d'entrée) ne se pose jamais sur un texte. Elle se coupe dans les réglages et en contraste élevé ; elle est immobile avec les animations réduites. La carte d'entrée est annoncée aux lecteurs d'écran et se passe d'un clic ou d'une touche.</li>
          <li>Annonce du changement de page aux lecteurs d'écran.</li>
          <li>Dans la visite, les commandes s'effacent après quelques secondes sans geste et reviennent au moindre mouvement. Elles restent affichées au clavier, avec les animations réduites, ou avec le réglage « Garder les commandes visibles ».</li>
        </ul>
      </section>

      <section aria-labelledby="ko">
        <h2 id="ko">Ce qui n'est pas encore conforme</h2>
        <ul>
          <li>Les tests avec lecteur d'écran (NVDA) et les audits automatiques (Lighthouse, WAVE) restent à mener et à documenter.</li>
          <li>Le contenu est uniquement en français ; certaines sources externes sont en anglais.</li>
          <li>La qualité de la voix de lecture dépend du navigateur et du système (voix française nécessaire).</li>
          <li>Les sites externes cités en sources ne relèvent pas de notre responsabilité.</li>
        </ul>
      </section>

      <section aria-labelledby="contact">
        <h2 id="contact">Un problème ?</h2>
        <p>
          Si vous rencontrez un obstacle, signalez-le dans le dépôt de code du projet : nous
          corrigerons en priorité les blocages. Aucune donnée personnelle n'est collectée par ce
          site.
        </p>
      </section>
    </div>
  );
}
