import Symbole from './Symbole.jsx';

// Le logo : le symbole et le nom. « devise » ajoute, sur grand écran, la ligne sous le nom.
export default function Logo({ taille = 32, devise = false }) {
  return (
    <span className="logo">
      <Symbole taille={taille} />
      <span className="logo-texte">
        <span className="logo-nom">Musée 2046</span>
        {devise && <span className="logo-devise">Les réussites de l'Humanité, des origines à 2046</span>}
      </span>
    </span>
  );
}
