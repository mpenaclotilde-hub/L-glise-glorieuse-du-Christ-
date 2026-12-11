import heroLogo from "../assets/egc-logo-static.png";
import lightModeLogo from "../assets/egc-logo-light.png";

export default function EgcHeroLogo({ dark = true }) {
  return (
    <div className="egc-site-hero-visual">
      <img
        src={dark ? heroLogo : lightModeLogo}
        alt="Logo de l’Église Glorieuse du Christ"
      />
    </div>
  );
}
