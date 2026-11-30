import heroLogo from "../assets/egc-logo-static.png";

export default function EgcHeroLogo() {
  return (
    <div className="egc-site-hero-visual">
      <img src={heroLogo} alt="Logo de l’Église Glorieuse du Christ" />
    </div>
  );
}
