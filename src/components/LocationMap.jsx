import { useCallback, useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Geolocation } from "@capacitor/geolocation";
import { LocateFixed, MapPin, Maximize2, Minimize2, Navigation, Phone, Route } from "lucide-react";
import churchImage from "../assets/church-location.jpg";

const CHURCHES = [
  {
    id: "brazzaville",
    city: "Brazzaville",
    title: "Église principale",
    landmark: "Dix Maisons, en face de la station",
    search: "Église Glorieuse du Christ Dix Maisons face station Brazzaville",
    phone: "+242 06 752 74 74",
    phoneLink: "+242067527474",
  },
  {
    id: "pointe-noire",
    city: "Pointe-Noire",
    title: "Église Glorieuse du Christ",
    landmark: "En face de l'hôtel Elais",
    search: "Église Glorieuse du Christ en face de l'hôtel Elais Pointe-Noire",
    phone: "+242 04 473 94 94",
    phoneLink: "+242044739494",
  },
  {
    id: "oyo",
    city: "Oyo",
    title: "Église Glorieuse du Christ",
    landmark: "Dans la grande mairie d'Oyo",
    search: "Grande Mairie d'Oyo, Oyo, République du Congo",
    phone: "+242 06 437 97 33",
    phoneLink: "+242064379733",
  },
];

function AndroidLocationMap({ dark }) {
  const [selectedChurchId, setSelectedChurchId] = useState(CHURCHES[0].id);
  const [coordinates, setCoordinates] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isRouteActive, setIsRouteActive] = useState(false);
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const [mapRefreshKey, setMapRefreshKey] = useState(0);
  const selectedChurch = CHURCHES.find((church) => church.id === selectedChurchId) || CHURCHES[0];

  const locateDevice = useCallback(async (recenter = false) => {
    setIsLoading(true);
    setErrorMessage("");
    try {
      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: recenter ? 0 : 60000,
      });
      setCoordinates({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
      if (recenter) {
        setMapRefreshKey((key) => key + 1);
      }
    } catch (error) {
      console.error("Impossible de récupérer la position de l’appareil :", error);
      const message = error?.message?.toLowerCase() || "";
      setErrorMessage(
        message.includes("permission") || message.includes("denied")
          ? "L’accès à la localisation est refusé. Autorisez-le dans les paramètres Android puis réessayez."
          : "Votre position n’a pas pu être déterminée. Vérifiez que la localisation est activée puis réessayez.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const restoreGrantedLocation = async () => {
      try {
        const permissions = await Geolocation.checkPermissions();
        if (active && permissions.location === "granted") {
          await locateDevice();
        }
      } catch (error) {
        console.error("Impossible de vérifier l’autorisation de localisation :", error);
      }
    };
    restoreGrantedLocation();
    return () => {
      active = false;
    };
  }, [locateDevice]);

  const mapUrl = coordinates
    ? isRouteActive
      ? `https://maps.google.com/maps?f=d&source=s_d&saddr=${coordinates.latitude},${coordinates.longitude}&daddr=${encodeURIComponent(selectedChurch.search)}&dirflg=d&output=embed`
      : `https://maps.google.com/maps?q=${encodeURIComponent(selectedChurch.search)}&output=embed`
    : "";

  return (
    <main className={`native-location-page${dark ? " is-dark" : ""}`}>
      <header className="native-location-header">
        <span className="native-location-kicker">ÉGLISE GLORIEUSE DU CHRIST</span>
        <h1>Trouver mon église</h1>
        <p>Choisissez une assemblée et découvrez votre itinéraire directement dans l’application.</p>
      </header>

      <section className="native-location-chooser" aria-label="Choisir une église">
        <div className="native-location-section-title">
          <MapPin size={18} aria-hidden="true" />
          <h2>Nos assemblées</h2>
        </div>
        <div className="native-location-church-list">
          {CHURCHES.map((church) => (
            <button
              key={church.id}
              type="button"
              className={`native-location-church${church.id === selectedChurchId ? " is-selected" : ""}`}
              onClick={() => setSelectedChurchId(church.id)}
              aria-pressed={church.id === selectedChurchId}
            >
              <span className="native-location-pin" aria-hidden="true">
                <MapPin size={17} />
              </span>
              <span className="native-location-church-copy">
                <strong>{church.city}</strong>
                <span>{church.landmark}</span>
              </span>
              <span className="native-location-radio" aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

      <section
        className={`native-location-map-card${isMapExpanded ? " is-expanded" : ""}`}
        aria-label={`Carte vers l’église de ${selectedChurch.city}`}
      >
        <div className="native-location-map-heading">
          <div>
            <span>ITINÉRAIRE</span>
            <h2>{selectedChurch.city}</h2>
          </div>
          <div className="native-location-map-heading-actions">
            {coordinates && (
              <button
                type="button"
                className="native-location-expand"
                onClick={() => setIsMapExpanded((expanded) => !expanded)}
                aria-label={isMapExpanded ? "Réduire la carte" : "Agrandir la carte en plein écran"}
                aria-pressed={isMapExpanded}
              >
                {isMapExpanded ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
              </button>
            )}
            <a
              className="native-location-phone"
              href={`tel:${selectedChurch.phoneLink}`}
              aria-label={`Appeler l'église de ${selectedChurch.city}`}
            >
              <Phone size={17} aria-hidden="true" />
            </a>
          </div>
        </div>

        {coordinates ? (
          <iframe
            key={mapRefreshKey}
            className="native-location-map-frame"
            src={mapUrl}
            title={isRouteActive
              ? `Itinéraire en voiture vers l’église de ${selectedChurch.city}`
              : `Carte de l’église de ${selectedChurch.city}`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        ) : (
          <div className="native-location-permission">
            <span className="native-location-permission-icon" aria-hidden="true">
              <LocateFixed size={25} />
            </span>
            <h3>Activez votre localisation</h3>
            <p>
              Votre position sert à calculer l’itinéraire vers l’église sélectionnée.
              Google Maps l’utilise dans la carte intégrée, sans quitter l’application.
            </p>
            <button
              type="button"
              className="native-location-action"
              onClick={locateDevice}
              disabled={isLoading}
            >
              <Navigation size={17} aria-hidden="true" />
              {isLoading ? "Recherche de votre position…" : "Me localiser"}
            </button>
            {errorMessage && <p className="native-location-error" role="alert">{errorMessage}</p>}
          </div>
        )}

        {coordinates && (
          <div className="native-location-map-actions">
            <button
              type="button"
              className={`native-location-route-action${isRouteActive ? " is-active" : ""}`}
              onClick={() => setIsRouteActive(true)}
              aria-pressed={isRouteActive}
            >
              <Route size={17} aria-hidden="true" />
              {isRouteActive ? "Itinéraire en voiture affiché" : "Afficher l’itinéraire"}
            </button>
            {isRouteActive && (
              <p className="native-location-route-hint">
                Google Maps affiche la durée estimée directement sur l’itinéraire.
              </p>
            )}
            <div className="native-location-map-footer">
              <span><span aria-hidden="true" />Position actuelle détectée</span>
              <button type="button" onClick={() => locateDevice(true)} disabled={isLoading}>
                <LocateFixed size={15} aria-hidden="true" />
                {isLoading ? "Recentrage…" : "Recentrer"}
              </button>
            </div>
          </div>
        )}
      </section>

      <a className="native-location-call" href={`tel:${selectedChurch.phoneLink}`}>
        <Phone size={17} aria-hidden="true" />
        Appeler l’église de {selectedChurch.city}
        <span>{selectedChurch.phone}</span>
      </a>
    </main>
  );
}

export default function LocationMap({ dark }) {
  if (Capacitor.getPlatform() === "android") {
    return <AndroidLocationMap dark={dark} />;
  }

  const colors = {
    background: dark ? "#242426" : "#ffffff",
    text: dark ? "#f5f5f7" : "#173b70",
    muted: dark ? "#a1a1a6" : "#6e6e73",
    border: dark ? "#38383a" : "#d2d2d7",
    page: dark ? "#1c1c1e" : "#f5f5f7",
  };

  return (
    <main
      style={{
        minHeight: "100%",
        padding: "24px 4px 100px",
        color: colors.text,
        background: colors.page,
      }}
    >
      <header style={{ margin: "0 auto 22px", maxWidth: 720 }}>
        <h1 style={{ fontSize: 26, margin: "0 0 8px" }}>
          Trouver mon église
        </h1>
        <p style={{ color: colors.muted, lineHeight: 1.6, margin: 0 }}>
          Retrouvez les Églises Glorieuses du Christ et ouvrez leur emplacement
          dans Google Maps pour préparer votre itinéraire.
        </p>
      </header>

      <section
        aria-label="Emplacements des églises"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 250px), 1fr))",
          gap: 14,
          maxWidth: 900,
          margin: "0 auto",
        }}
      >
        {CHURCHES.map((church) => {
          const mapSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(church.search)}`;
          const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(church.search)}`;

          return (
            <article
              key={church.id}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                padding: 20,
                borderRadius: 18,
                background: colors.background,
                border: `1px solid ${colors.border}`,
                boxShadow: "0 4px 16px rgba(26,39,68,0.06)",
              }}
            >
              <img
                src={churchImage}
                alt={`Église Glorieuse du Christ à ${church.city}`}
                style={{
                  width: "100%",
                  height: 150,
                  marginBottom: 16,
                  borderRadius: 12,
                  objectFit: "cover",
                }}
              />
              <h2 style={{ fontSize: 19, margin: "0 0 4px" }}>
                {church.city}
              </h2>
              <p style={{ fontWeight: 700, margin: "0 0 8px" }}>
                {church.title}
              </p>
              <p
                style={{
                  color: colors.muted,
                  lineHeight: 1.5,
                  margin: "0 0 18px",
                  flex: 1,
                }}
              >
                {church.landmark}
              </p>
              <a
                href={`tel:${church.phoneLink}`}
                style={{
                  color: colors.text,
                  marginBottom: 16,
                  textDecoration: "none",
                }}
              >
                Téléphone : {church.phone}
              </a>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                <a
                  href={mapSearchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: "#ffffff",
                    background: "#173b70",
                    borderRadius: 10,
                    padding: "10px 13px",
                    fontSize: 13,
                    fontWeight: 700,
                    textDecoration: "none",
                  }}
                >
                  Voir sur la carte
                </a>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: colors.text,
                    border: `1px solid ${colors.border}`,
                    borderRadius: 10,
                    padding: "10px 13px",
                    fontSize: 13,
                    fontWeight: 700,
                    textDecoration: "none",
                  }}
                >
                  Itinéraire
                </a>
              </div>
            </article>
          );
        })}
      </section>
      <p
        style={{
          maxWidth: 900,
          margin: "16px auto 0",
          color: colors.muted,
          fontSize: 12,
          lineHeight: 1.5,
        }}
      >
        Les liens ouvrent une recherche Google Maps à partir des repères
        indiqués. Pour afficher un point précis, les adresses ou coordonnées
        exactes de chaque église devront être confirmées.
      </p>
    </main>
  );
}
