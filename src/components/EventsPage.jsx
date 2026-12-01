import { useState, useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { API_URL as API } from "../services/apiConfig";
import { getOfflineData, setOfflineData } from "../services/offlineStorage.js";
import { getSpeakerPortrait } from "../services/speakerPortraits.js";
import { useNetworkStatus } from "../services/useNetworkStatus.js";
import fallbackImage from "../assets/egc-worship.jpg";
import egcLogo from "../assets/logoNew-transparent.png";

const getEventTitle = (event) => event.title || event.titre || "Événement";
const getEventCategory = (event) => event.cat || event.type || "Événement";
const getEventDescription = (event) => event.contenu || event.description || "";
const getEventImageUrl = (image) => {
  if (!image) return fallbackImage;
  if (/^https?:\/\//i.test(image) || image.includes("/assets/")) return image;
  return `${API}/${image.replace(/^\/+/, "")}`;
};

export default function EventsPage({ dark }) {
const isAndroidApp = Capacitor.getPlatform() === "android";
const { isOnline } = useNetworkStatus();
const [EVENTS,setEVENTS] = useState([]);
const [eventsUnavailable, setEventsUnavailable] = useState(false);
const [cachedEvents, setCachedEvents] = useState(() => {
  try {
    const cached = JSON.parse(localStorage.getItem("evenements") || "[]");
    return Array.isArray(cached) ? cached : [];
  } catch {
    return [];
  }
});
const C = {
  bg: dark ? "#1c1c1e" : "#f5f5f7",
  card: dark ? "#242426" : "#ffffff",
  cardAlt: dark ? "#2c2c2e" : "#f5f5f7",
  primary: "#173b70",
  accent: "#c9a84c",
  text: dark ? "#f5f5f7" : "#173b70",
  textSub: dark ? "#a1a1a6" : "#6e6e73",
  border: dark ? "#38383a" : "#d2d2d7",
};
    useEffect(() => {
      let active = true;
      getOfflineData("cache:annonces")
        .then((cached) => {
          if (active && Array.isArray(cached)) {
            setEVENTS((current) => current.length > 0 ? current : cached);
          }
        })
        .catch((error) => {
          console.error("Impossible de lire les annonces hors ligne :", error);
        });
      return () => {
        active = false;
      };
    }, []);

   // Récupérer les annonces depuis le serveur
    useEffect(() => {
      if (!isOnline) return;
      const fetchFideles = async () => {
        try {
          const res = await fetch(`${API}/api/annonces`, {
            cache: "no-store",
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          
          const data = await res.json();
          if (!Array.isArray(data)) throw new Error("Réponse d’annonces invalide.");
          setEVENTS(data);
          setCachedEvents(data);
          await setOfflineData("cache:annonces", data);
          localStorage.setItem("evenements", JSON.stringify(data));
          setEventsUnavailable(false);
         
        } catch (error) {
          console.error("Unable to load church announcements:", error);
          setEventsUnavailable(true);
         
        } 
      };
      fetchFideles();
    }, [isOnline]);

    useEffect(() => {
      if (EVENTS.length === 0 && cachedEvents.length > 0) setEVENTS(cachedEvents);
    }, [EVENTS.length, cachedEvents]);
  
 /* const EVENTS = [
  
  { id: 1, type: "culte",  title: "Culte du dimanche", freq: "Hebdomadaire", date: "2026-05-10", lieu: "10 maison", contenu: "venez vivre une presence divine avec nous", img: API+"/uploads/1778046247872.png" },
  
  { id: 2, type: "formation", emoji: "📚", title: "Étude Biblique", freq: "Hebdomadaire", date: "Vendredi soir", lieu: "Salle d'étude", contenu: "Exploration approfondie des Écritures avec discussion interactive et application pratique pour la vie quotidienne.", img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=700&q=80" },
  
  { id: 3, type: "priere", emoji: "🙌", title: "Réunion de Prière", freq: "Hebdomadaire", date: "Mardi 19h00", lieu: "Sanctuaire", contenu: "Intercession collective pour la nation, l'église, les familles et les besoins personnels des membres.", img: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=700&q=80" },
  
  // ... ajoute tous les autres événements ici
  
];*/
  

  
const CATEGORIES = [
  
  { key: "tous", label: "Tous", emoji: "🔮" },
  { key: "Culte", label: "Culte", emoji: "☀️" },
  { key: "Formation", label: "Formation", emoji: "📖" },
  { key: "Séminaire", label: "Séminaire", emoji: "🎤" },
  { key: "Prière", label: "Prière", emoji: "🤲" },
  
  { key: "Spéciaux", label: "Spéciaux", emoji: "🎉" },
  
  { key: "Retraite", label: "Retraite", emoji: "🏕️" },
  
];
  
  const [activeCat, setActiveCat] = useState("tous");
  const [searchQuery, setSearchQuery] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showAllEvents, setShowAllEvents] = useState(false);
  
  const normalizedSearch = searchQuery.trim().toLocaleLowerCase();
  const normalizedLocation = locationQuery.trim().toLocaleLowerCase();
  const filteredEvents = EVENTS.filter((event) => {
    const matchesCategory =
      activeCat === "tous" || getEventCategory(event) === activeCat;
    const matchesLocation =
      !normalizedLocation ||
      String(event.lieu || "").toLocaleLowerCase().includes(normalizedLocation);
    const searchableText = [
      getEventTitle(event),
      getEventCategory(event),
      getEventDescription(event),
      event.orateur,
      event.lieu,
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase();

    return matchesCategory &&
      matchesLocation &&
      (!normalizedSearch || searchableText.includes(normalizedSearch));
  });
  const visibleWebEvents = showAllEvents ? filteredEvents : filteredEvents.slice(0, 6);
  const featuredEvent = filteredEvents[0];
  const featuredSpeakerImage = featuredEvent
    ? featuredEvent.orateurImage
      ? getEventImageUrl(featuredEvent.orateurImage)
      : getSpeakerPortrait(featuredEvent.orateur)
    : "";
  const selectedSpeakerImage = selectedEvent
    ? selectedEvent.orateurImage
      ? getEventImageUrl(selectedEvent.orateurImage)
      : getSpeakerPortrait(selectedEvent.orateur)
    : "";

  return isAndroidApp ? (
    <div className={`events-page${dark ? " is-dark" : ""}`} style={{ background: C.bg }}>
      <header className="events-page-header">
        <div className="events-page-location">
          <img
            className="events-location-mark"
            src={egcLogo}
            alt=""
            aria-hidden="true"
          />
          <span>
            <small>ÉVÉNEMENTS</small>
            <strong>Église Glorieuse du Christ</strong>
          </span>
        </div>
        <h1>Découvrez nos événements</h1>
        <p>Retrouvez les rendez-vous et les temps forts de l’Église.</p>
        <label className="events-search">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 4.5 4.5" />
          </svg>
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Rechercher un événement"
            aria-label="Rechercher un événement"
          />
        </label>
      </header>

      {featuredEvent && (
        <section className="events-section events-featured-section">
          <div className="events-section-heading">
            <div>
              <span>À DÉCOUVRIR</span>
              <h2>Événement à la une</h2>
            </div>
            <a href="#events-upcoming">Tout voir</a>
          </div>
          <button
            type="button"
            className="events-featured-card"
            onClick={() => setSelectedEvent(featuredEvent)}
          >
            <img
              className="events-featured-background"
              src={getEventImageUrl(featuredEvent.image || featuredEvent.img)}
              alt=""
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = fallbackImage;
              }}
            />
            <span className="events-featured-shade" aria-hidden="true" />
            <span className="events-featured-glow" aria-hidden="true" />
            <div className="events-featured-copy">
              <span className="events-featured-category">
                {getEventCategory(featuredEvent)}
              </span>
              <h3>{getEventTitle(featuredEvent)}</h3>
              <p>
                {featuredEvent.date || featuredEvent.dateEvent || "Date à confirmer"}
                {featuredEvent.lieu ? ` · ${featuredEvent.lieu}` : ""}
              </p>
              <span className="events-featured-cta">Découvrir l’événement <span aria-hidden="true">→</span></span>
            </div>
            {featuredSpeakerImage && (
              <img
                className={`events-featured-speaker${featuredEvent.orateurImage ? "" : " is-transparent-portrait"}`}
                src={featuredSpeakerImage}
                alt={featuredEvent.orateur || ""}
              />
            )}
          </button>
        </section>
      )}

      <section className="events-section events-categories-section">
        <div className="events-section-heading">
          <div>
            <span>PARCOURIR</span>
            <h2>Catégories</h2>
          </div>
          <span className="events-section-link">Toutes</span>
        </div>
        <div className="events-category-list">
          {CATEGORIES.map((category) => (
            <button
              key={category.key}
              type="button"
              className={`events-category-chip${activeCat === category.key ? " active" : ""}`}
              onClick={() => setActiveCat(category.key)}
              aria-pressed={activeCat === category.key}
            >
              <span aria-hidden="true">{category.emoji}</span>
              {category.label}
            </button>
          ))}
        </div>
      </section>
  

  
      <section className="events-section events-upcoming-section" id="events-upcoming">
        <div className="events-section-heading">
          <div>
            <span>NE MANQUEZ RIEN</span>
            <h2>
              {activeCat === "tous"
                ? "Événements à venir"
                : CATEGORIES.find((category) => category.key === activeCat)?.label}
            </h2>
          </div>
          <span className="events-count">{filteredEvents.length}</span>
        </div>

        {filteredEvents.length === 0 ? (
          <div className="events-empty-state">
            <p>
              {eventsUnavailable
                ? "Les événements ne sont pas disponibles pour le moment. Réessayez plus tard."
                : normalizedSearch
                  ? "Aucun événement ne correspond à votre recherche."
                  : "Aucun événement dans cette catégorie."}
            </p>
          </div>
        ) : (
          <div className="events-upcoming-grid">
            {filteredEvents.map((event) => {
              const posterUrl = getEventImageUrl(event.image || event.img);
              const cardImageUrl = event.orateurImage
                ? getEventImageUrl(event.orateurImage)
                : posterUrl;
              const cardSpeakerImage = event.orateurImage
                ? getEventImageUrl(event.orateurImage)
                : getSpeakerPortrait(event.orateur);

              return (
                <button
                  key={event.id}
                  type="button"
                  aria-haspopup="dialog"
                  className="event-card events-upcoming-card"
                  onClick={() => setSelectedEvent(event)}
                >
                  <div className="events-card-image-frame">
                    <img
                      src={cardImageUrl}
                      alt=""
                      className="events-card-image"
                      onError={(eventTarget) => {
                        eventTarget.currentTarget.onerror = null;
                        eventTarget.currentTarget.src = posterUrl;
                      }}
                    />
                    <span className="events-card-category">{getEventCategory(event)}</span>
                  </div>
                  <div className="events-card-copy">
                    <p className="events-card-meta">
                      <span>{event.date || event.dateEvent || "Date à confirmer"}</span>
                      {event.lieu && <span>{event.lieu}</span>}
                    </p>
                    <h3>{getEventTitle(event)}</h3>
                    <p className="events-card-description">
                      {getEventDescription(event).length > 90
                        ? `${getEventDescription(event).slice(0, 90)}…`
                        : getEventDescription(event)}
                    </p>
                    {event.orateur && (
                      <div className="events-card-speaker">
                        {cardSpeakerImage && (
                          <img
                            src={cardSpeakerImage}
                            alt={event.orateur}
                            onError={(eventTarget) => {
                              eventTarget.currentTarget.style.display = "none";
                            }}
                          />
                        )}
                        <span>Orateur · {event.orateur}</span>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
  

  
      {/* ══════════ MODAL ══════════ */}
  
      {selectedEvent && (
  
        <div
          className="events-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedEvent(null);
          }}
        >
          <div
            className="event-details-modal events-modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-details-title"
          >
            <div className="events-modal-hero">
              <img
                className="events-modal-background"
                src={getEventImageUrl(selectedEvent.image || selectedEvent.img)}
                alt=""
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = fallbackImage;
                }}
              />
              {selectedSpeakerImage && (
                <img
                  className={`events-modal-speaker${selectedEvent.orateurImage ? "" : " is-transparent-portrait"}`}
                  src={selectedSpeakerImage}
                  alt={selectedEvent.orateur || ""}
                />
              )}
              <span className="events-modal-category">{getEventCategory(selectedEvent)}</span>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Fermer les détails de l’événement"
                className="events-modal-close"
              >
                ✕
              </button>
            </div>
  
            <div className="events-modal-content p-6">
  
              <h3 id="event-details-title" className="font-display text-2xl font-bold text-stone-900 mb-2">
  
                {getEventTitle(selectedEvent)}
  
              </h3>
  
              <p className="text-sm text-stone-500 leading-relaxed mb-5">
  
                {getEventDescription(selectedEvent)}
  
              </p>
  
              <div className="grid grid-cols-2 gap-3">

                {selectedEvent.orateur && (
                  <div className="bg-blue-50 rounded-xl p-3 col-span-2">
                    <p className="text-xs text-blue-600 mb-1 uppercase tracking-wide">
                      Orateur
                    </p>
                    <div className="flex items-center gap-3">
                      {selectedSpeakerImage && (
                        <img
                          src={selectedSpeakerImage}
                          alt={selectedEvent.orateur}
                          className="events-modal-avatar w-16 h-16 rounded-full object-cover"
                          onError={(eventTarget) => {
                            eventTarget.currentTarget.style.display = "none";
                          }}
                        />
                      )}
                      <p className="text-sm font-semibold text-blue-800">
                        {selectedEvent.orateur}
                      </p>
                    </div>
                  </div>
                )}
  
                <div className="bg-stone-50 rounded-xl p-3">
  
                  <p className="text-xs text-stone-400 mb-1 uppercase tracking-wide">
  
                    Date
  
                  </p>
  
                  <p className="text-sm font-semibold text-stone-700">
  
                    {selectedEvent.date || selectedEvent.dateEvent || "À confirmer"}
  
                  </p>
  
                </div>
  
                <div className="bg-stone-50 rounded-xl p-3">
  
                  <p className="text-xs text-stone-400 mb-1 uppercase tracking-wide">
  
                    Lieu
  
                  </p>
  
                  <p className="text-sm font-semibold text-stone-700">
  
                    {selectedEvent.lieu || "À confirmer"}
  
                  </p>
  
                </div>
  
                <div className="bg-amber-50 rounded-xl p-3 col-span-2">
  
                  <p className="text-xs text-amber-600 mb-1 uppercase tracking-wide">
  
                    Fréquence
  
                  </p>
  
                  <p className="text-sm font-semibold text-amber-800">
  
                    {selectedEvent.heure || selectedEvent.freq || "À confirmer"}
  
                  </p>
  
                </div>

              </div>
  
            </div>
  
          </div>
  
        </div>
  
      )}
    </div>
  ) : (
    <div className="events-site-page">
      <section className="events-site-hero">
        <div className="events-site-hero-glow events-site-hero-glow-one" aria-hidden="true" />
        <div className="events-site-hero-glow events-site-hero-glow-two" aria-hidden="true" />
        <div className="events-site-hero-orbit events-site-hero-orbit-one" aria-hidden="true" />
        <div className="events-site-hero-orbit events-site-hero-orbit-two" aria-hidden="true" />
        {EVENTS.slice(0, 2).map((event, index) => (
          <div
            key={event.id}
            className={`events-site-hero-image events-site-hero-image-${index + 1}`}
            aria-hidden="true"
          >
            <img
              src={getEventImageUrl(event.orateurImage || event.image || event.img)}
              alt=""
              onError={(eventTarget) => {
                eventTarget.currentTarget.onerror = null;
                eventTarget.currentTarget.src = fallbackImage;
              }}
            />
          </div>
        ))}
        <div className="events-site-hero-content">
          <span className="events-site-eyebrow">Vivez les temps forts de l’EGC</span>
          <h1>Découvrez nos prochains événements</h1>
          <p>Des rendez-vous pour grandir, partager et vivre la foi ensemble.</p>
          <div className="events-site-search" role="search">
            <label className="events-site-search-field">
              <span className="events-site-search-icon" aria-hidden="true">⌕</span>
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setShowAllEvents(false);
                }}
                placeholder="Rechercher un événement"
                aria-label="Rechercher un événement"
              />
            </label>
            <label className="events-site-search-field">
              <span className="events-site-search-icon" aria-hidden="true">⌖</span>
              <input
                type="search"
                value={locationQuery}
                onChange={(event) => {
                  setLocationQuery(event.target.value);
                  setShowAllEvents(false);
                }}
                placeholder="Lieu"
                aria-label="Filtrer par lieu"
              />
            </label>
            <label className="events-site-search-field events-site-category-field">
              <span className="events-site-search-icon" aria-hidden="true">▦</span>
              <select
                value={activeCat}
                onChange={(event) => {
                  setActiveCat(event.target.value);
                  setShowAllEvents(false);
                }}
                aria-label="Filtrer par catégorie"
              >
                {CATEGORIES.map((category) => (
                  <option key={category.key} value={category.key}>
                    {category.key === "tous" ? "Toutes les catégories" : category.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="events-site-search-submit"
              aria-label="Rechercher les événements"
              onClick={() => document.getElementById("events-featured")?.scrollIntoView({ behavior: "smooth" })}
            >
              <span aria-hidden="true">⌕</span>
            </button>
          </div>
        </div>
      </section>

      <main className="events-site-content" id="events-featured">
        <header className="events-site-section-heading">
          <span>À venir à l’EGC</span>
          <h2>
            {activeCat === "tous"
              ? "Événements à découvrir"
              : CATEGORIES.find((category) => category.key === activeCat)?.label}
          </h2>
          <p>Retrouvez les prochains rendez-vous de notre communauté.</p>
        </header>

        {filteredEvents.length === 0 ? (
          <div className="events-site-empty-state">
            <p>
              {eventsUnavailable
                ? "Les événements ne sont pas disponibles pour le moment. Réessayez plus tard."
                : "Aucun événement ne correspond à votre recherche."}
            </p>
          </div>
        ) : (
          <>
            <div className="events-site-grid">
              {visibleWebEvents.map((event) => {
                const cardSpeakerImage = event.orateurImage
                  ? getEventImageUrl(event.orateurImage)
                  : getSpeakerPortrait(event.orateur);

                return (
                  <article className="events-site-card" key={event.id}>
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      className="events-site-card-open"
                      onClick={() => setSelectedEvent(event)}
                    >
                      <span className="events-site-card-image">
                        <img
                          src={getEventImageUrl(event.image || event.img)}
                          onError={(eventTarget) => {
                            eventTarget.currentTarget.onerror = null;
                            eventTarget.currentTarget.src = fallbackImage;
                          }}
                          alt=""
                        />
                        <span className="events-site-card-category">{getEventCategory(event)}</span>
                      </span>
                      <span className="events-site-card-copy">
                        <span className="events-site-card-title">{getEventTitle(event)}</span>
                        <span className="events-site-card-meta">
                          <span aria-hidden="true">◷</span>
                          {event.date || event.dateEvent || "Date à confirmer"}
                        </span>
                        <span className="events-site-card-footer">
                          <span>
                            <small>Organisé par</small>
                            <strong>{event.orateur || "Église Glorieuse du Christ"}</strong>
                          </span>
                          {cardSpeakerImage && (
                            <img
                              className="events-site-card-avatar"
                              src={cardSpeakerImage}
                              alt=""
                              onError={(eventTarget) => {
                                eventTarget.currentTarget.style.display = "none";
                              }}
                            />
                          )}
                          <span className="events-site-card-arrow" aria-hidden="true">↗</span>
                        </span>
                      </span>
                    </button>
                  </article>
                );
              })}
            </div>
            {filteredEvents.length > 6 && (
              <button
                type="button"
                className="events-site-more"
                onClick={() => setShowAllEvents((showing) => !showing)}
              >
                {showAllEvents ? "Afficher moins" : "Voir plus d’événements"}
                <span aria-hidden="true">{showAllEvents ? "↑" : "→"}</span>
              </button>
            )}
          </>
        )}
      </main>

      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedEvent(null);
          }}
        >
          <div
            className="event-details-modal bg-white rounded-3xl overflow-hidden w-[92%] max-w-md shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-details-title"
          >
            <div className="relative h-52 overflow-hidden">
              <img
                src={getEventImageUrl(selectedEvent.image || selectedEvent.img)}
                alt={getEventTitle(selectedEvent)}
                className="w-full h-full object-cover"
                onError={(eventTarget) => {
                  eventTarget.currentTarget.onerror = null;
                  eventTarget.currentTarget.src = fallbackImage;
                }}
              />
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Fermer les détails de l’événement"
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/40 backdrop-blur text-white text-lg flex items-center justify-center hover:bg-black/60 transition"
              >
                ✕
              </button>
              <span className="absolute bottom-3 left-4 text-xs font-bold text-white/90 bg-black/30 backdrop-blur-sm rounded-full px-3 py-1">
                {getEventCategory(selectedEvent)}
              </span>
            </div>
            <div className="p-6">
              <h3
                id="event-details-title"
                className="font-display text-2xl font-bold text-stone-900 mb-2"
              >
                {getEventTitle(selectedEvent)}
              </h3>
              <p className="text-sm text-stone-500 leading-relaxed mb-5">
                {getEventDescription(selectedEvent)}
              </p>
              <div className="grid grid-cols-2 gap-3">
                {selectedEvent.orateur && (
                  <div className="bg-blue-50 rounded-xl p-3 col-span-2">
                    <p className="text-xs text-blue-600 mb-1 uppercase tracking-wide">
                      Orateur
                    </p>
                    <div className="flex items-center gap-3">
                      {selectedSpeakerImage && (
                        <img
                          src={selectedSpeakerImage}
                          alt={selectedEvent.orateur}
                          className="w-16 h-16 rounded-full object-cover"
                          onError={(eventTarget) => {
                            eventTarget.currentTarget.style.display = "none";
                          }}
                        />
                      )}
                      <p className="text-sm font-semibold text-blue-800">
                        {selectedEvent.orateur}
                      </p>
                    </div>
                  </div>
                )}
                <div className="bg-stone-50 rounded-xl p-3">
                  <p className="text-xs text-stone-400 mb-1 uppercase tracking-wide">Date</p>
                  <p className="text-sm font-semibold text-stone-700">
                    {selectedEvent.date || selectedEvent.dateEvent || "À confirmer"}
                  </p>
                </div>
                <div className="bg-stone-50 rounded-xl p-3">
                  <p className="text-xs text-stone-400 mb-1 uppercase tracking-wide">Lieu</p>
                  <p className="text-sm font-semibold text-stone-700">
                    {selectedEvent.lieu || "À confirmer"}
                  </p>
                </div>
                <div className="bg-amber-50 rounded-xl p-3 col-span-2">
                  <p className="text-xs text-amber-600 mb-1 uppercase tracking-wide">
                    Fréquence
                  </p>
                  <p className="text-sm font-semibold text-amber-800">
                    {selectedEvent.heure || selectedEvent.freq || "À confirmer"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
