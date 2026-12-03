import heroLogo from "../assets/egc-logo-static.png";
import themeLightLogo from "../assets/egc-theme-light-logo.png";

export default function EgcHeroLogo({ dark = true }) {
  return (
    <div className="egc-site-hero-visual">
      <img
        src={dark ? heroLogo : themeLightLogo}
        alt="Logo de l’Église Glorieuse du Christ"
      />
    </div>
  );
}
