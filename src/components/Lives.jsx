import { useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, Play, Radio, X } from "lucide-react";
import { API_URL } from "../services/apiConfig.js";
import { fetchLiveStatus, LIVE_CACHE_KEY, readCachedLiveStatus } from "../services/liveStatus.js";
import egcLogo from "../assets/logoNew-transparent.png";
import churchImage from "../assets/egc-worship.jpg";
const VIDEOS_CACHE_KEY = "egc-live-videos";
const DEFAULT_CHANNEL_URL = "https://youtube.com/@egliseglorieuseduchrist";
const DEFAULT_LIVE_VIDEO_ID = import.meta.env.VITE_YOUTUBE_VIDEO_ID || "";
const FALLBACK_VIDEOS = [
  { id: "-L5muQwfe28", title: "Prédication du 1er dimanche du mois", sundayOfMonth: 1 },
  { id: "5e6qmOq2spA", title: "Prédication du 2e dimanche du mois", sundayOfMonth: 2 },
  { id: "_SN_Nf5rjBg", title: "Prédication du 3e dimanche du mois", sundayOfMonth: 3 },
  { id: "MHBnX57oivs", title: "Prédication du 4e dimanche du mois", sundayOfMonth: 4 },
];
const SUNDAY_LABELS = ["1er dimanche du mois", "2e dimanche du mois", "3e dimanche du mois", "4e dimanche du mois"];

function readCache(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    return value ?? fallback;
  } catch (error) {
    console.error(`Unable to read ${key} cache:`, error);
    return fallback;
  }
}

export const Lives = ({ dark }) => {
  const isAndroidApp = Capacitor.getPlatform() === "android";
  const cachedLive = readCachedLiveStatus();
  const [live, setLive] = useState(
    cachedLive || (DEFAULT_LIVE_VIDEO_ID
      ? { actif: true, videoId: DEFAULT_LIVE_VIDEO_ID }
      : { actif: false, url: DEFAULT_CHANNEL_URL }),
  );
  const [videos, setVideos] = useState(() => {
    const cached = readCache(VIDEOS_CACHE_KEY, []);
    return Array.isArray(cached) && cached.length > 0 ? cached : FALLBACK_VIDEOS;
  });
  const displayedVideos = isAndroidApp
    ? videos.filter((video) => video.sundayOfMonth).slice(0, 4)
    : videos;
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedReplay, setSelectedReplay] = useState(false);
  const [isPlayingInCover, setIsPlayingInCover] = useState(false);
  const [activeTab, setActiveTab] = useState("live");
  const [expandedVideo, setExpandedVideo] = useState(false);
  const [videosLoading, setVideosLoading] = useState(() => videos.length === 0);
  const [videosError, setVideosError] = useState("");
  const [liveLoading, setLiveLoading] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [isDesktopWeb, setIsDesktopWeb] = useState(
    () => window.matchMedia("(min-width: 768px)").matches,
  );
  const replayCarouselRefs = useRef({});
  const liveVideoId = live?.videoId || (live?.url
    ? (() => {
      try {
        return new URL(live.url).searchParams.get("v");
      } catch (error) {
        console.error("Invalid cached live URL:", error);
        return null;
      }
    })()
    : null);
  const liveIsActive = Boolean(live?.actif && liveVideoId);
  const displayedVideo = isAndroidApp && activeTab === "videos"
    ? selectedVideo || displayedVideos[0] || null
    : liveIsActive && !selectedReplay
    ? { id: liveVideoId, title: "Direct de l’église" }
    : selectedVideo || displayedVideos[0] || null;
  const showingLive = liveIsActive && !selectedReplay && (!isAndroidApp || activeTab !== "videos");

  const formatDate = (value) => {
    if (!value) return "";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? ""
      : new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(date);
  };
  const getSundayLabel = (video) =>
    SUNDAY_LABELS[(video.sundayOfMonth || 0) - 1] || "Culte du dimanche";
  const webVideoSections = [
    {
      id: "events",
      title: "Événements de l’église",
      videos: videos.filter((video) => !video.sundayOfMonth),
    },
    {
      id: "services",
      title: "Cultes du dimanche",
      videos: videos.filter((video) => video.sundayOfMonth),
    },
  ].filter((section) => section.videos.length > 0);

  const renderVideoCards = (videoList) => videoList.map((video) => {
    const active = isAndroidApp
      ? (selectedVideo || displayedVideos[0])?.id === video.id
      : displayedVideo?.id === video.id;
    const videoLabel = video.sundayOfMonth
      ? getSundayLabel(video)
      : isAndroidApp ? "Vidéo de l’église" : "Événement de l’église";
    return (
      <button
        key={video.id}
        type="button"
        className={isAndroidApp
          ? `native-live-video-card${active ? " is-active" : ""}`
          : `web-live-video-card${active ? " is-active" : ""}`}
        onClick={() => {
          setSelectedVideo(video);
          if (isAndroidApp) {
            setActiveTab("videos");
          } else if (isDesktopWeb) {
            setSelectedReplay(true);
            setIsPlayingInCover(true);
          }
        }}
        aria-pressed={active}
        style={isAndroidApp ? undefined : {
          padding: 8,
          border: `2px solid ${active ? "#c9a84c" : "transparent"}`,
          borderRadius: 12,
          background: "#171717",
          color: "#f5f5f5",
          textAlign: "left",
          cursor: "pointer",
        }}
      >
        <img
          src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
          alt=""
          loading="lazy"
          className={isAndroidApp ? "native-live-video-thumbnail" : "web-live-video-thumbnail"}
        />
        <span className={isAndroidApp ? "native-live-video-copy" : undefined}>
          <strong style={isAndroidApp ? undefined : { display: "block", marginTop: 7 }}>{videoLabel}</strong>
          <span style={isAndroidApp ? undefined : { display: "block", marginTop: 5, fontSize: 13 }}>
            {video.title}
          </span>
        </span>
        {formatDate(video.date) && (
          <span className={isAndroidApp ? "native-live-video-date" : undefined} style={isAndroidApp ? undefined : { display: "block", marginTop: 5, fontSize: 12, opacity: 0.75 }}>
            {formatDate(video.date)}
          </span>
        )}
        {isAndroidApp && <Play className="native-live-video-play" size={18} aria-hidden="true" />}
      </button>
    );
  });

  useEffect(() => {
    const controller = new AbortController();

    const loadLive = async () => {
      try {
        const data = await fetchLiveStatus(controller.signal);
        setLive(data);
        localStorage.setItem(LIVE_CACHE_KEY, JSON.stringify(data));
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Impossible de charger le statut du direct :", error);
        }
      } finally {
        if (!controller.signal.aborted) setLiveLoading(false);
      }
    };

    loadLive();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadVideos = async () => {
      try {
        const videosUrl = `${API_URL}/api/videos${isAndroidApp ? "" : "?scope=all"}`;
        const response = await fetch(videosUrl, { cache: "no-store" });
        const data = await response.json();
        if (!response.ok || !Array.isArray(data)) {
          throw new Error(data?.message || "Réponse vidéo invalide.");
        }
        if (cancelled) return;
        setVideos(data);
        setSelectedVideo((current) => current || data[0] || null);
        localStorage.setItem(VIDEOS_CACHE_KEY, JSON.stringify(data));
        setVideosError(
          !isAndroidApp && response.headers.get("X-Video-Archive") === "recent-only"
            ? "L’archive complète nécessite une clé YouTube Data API configurée sur le serveur. Seules les vidéos récentes sont affichées."
            : "",
        );
      } catch (error) {
        console.error("Impossible de charger les vidéos YouTube :", error);
        if (!cancelled) {
          setVideosError(
            isAndroidApp
              ? "Connexion indisponible : les quatre dernières prédications sont affichées."
              : "Connexion indisponible : les dernières vidéos enregistrées sont affichées.",
          );
        }
      } finally {
        if (!cancelled) setVideosLoading(false);
      }
    };

    loadVideos();
    return () => {
      cancelled = true;
    };
  }, [isAndroidApp]);

  useEffect(() => {
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotionPreference = () => setPrefersReducedMotion(motionPreference.matches);
    motionPreference.addEventListener("change", updateMotionPreference);
    return () => motionPreference.removeEventListener("change", updateMotionPreference);
  }, []);

  useEffect(() => {
    const desktopViewport = window.matchMedia("(min-width: 768px)");
    const updateDesktopViewport = () => setIsDesktopWeb(desktopViewport.matches);
    desktopViewport.addEventListener("change", updateDesktopViewport);
    return () => desktopViewport.removeEventListener("change", updateDesktopViewport);
  }, []);

  return (
    <div
      className={isAndroidApp ? `native-live-page${dark ? " is-dark" : ""}` : `web-live-page${dark ? " is-dark" : ""}`}
    >
      {isAndroidApp ? (
        <section className="native-live-hero">
          <img className="native-live-hero-image" src={churchImage} alt="" />
          <span className="native-live-hero-shade" aria-hidden="true" />
          <img className="native-live-hero-logo" src={egcLogo} alt="Église Glorieuse du Christ" />
          <div className="native-live-hero-copy">
            <span className="native-live-eyebrow">ÉGLISE GLORIEUSE DU CHRIST</span>
            <h1>Vivez les cultes en direct</h1>
            <p>Retrouvez les célébrations et les prédications de l’Église.</p>
            <span className={`native-live-status${liveIsActive ? " is-live" : ""}`} role="status">
              <span aria-hidden="true" />
              {liveLoading ? "Recherche du direct…" : liveIsActive ? "EN DIRECT" : "REDIFFUSIONS DISPONIBLES"}
            </span>
          </div>
        </section>
      ) : (
        <section className={`web-live-cover${isPlayingInCover && isDesktopWeb ? " is-playing" : ""}`}>
          <img
            className="web-live-cover-image"
            src={displayedVideo
              ? `https://i.ytimg.com/vi/${displayedVideo.id}/hqdefault.jpg`
              : churchImage}
            alt=""
          />
          {isDesktopWeb && isPlayingInCover && displayedVideo ? (
            <iframe
              key={`cover-player-${displayedVideo.id}`}
              className="web-live-cover-player"
              src={`https://www.youtube.com/embed/${displayedVideo.id}?autoplay=1&controls=1&playsinline=1&rel=0&origin=${encodeURIComponent(window.location.origin)}`}
              title={displayedVideo.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              referrerPolicy="unsafe-url"
              allowFullScreen
            />
          ) : isDesktopWeb && !prefersReducedMotion && displayedVideo ? (
            <iframe
              className="web-live-cover-video"
              src={`https://www.youtube.com/embed/${displayedVideo.id}?autoplay=1&mute=1&controls=0&disablekb=1&loop=1&playlist=${displayedVideo.id}&playsinline=1&rel=0&modestbranding=1&origin=${encodeURIComponent(window.location.origin)}`}
              title="Aperçu muet du direct YouTube"
              allow="autoplay; encrypted-media"
              tabIndex={-1}
              aria-hidden="true"
            />
          ) : null}
          {(!isPlayingInCover || !isDesktopWeb) && (
            <>
              <span className="web-live-cover-shade" aria-hidden="true" />
              <img className="web-live-cover-logo" src={egcLogo} alt="Église Glorieuse du Christ" />
            </>
          )}
          {(!isPlayingInCover || !isDesktopWeb) && <div className="web-live-cover-copy">
            <span className="web-live-cover-eyebrow">
              {!isDesktopWeb
                ? "ÉGLISE GLORIEUSE DU CHRIST"
                : liveLoading
                  ? "ÉGLISE GLORIEUSE DU CHRIST"
                  : showingLive
                    ? "● EN DIRECT SUR YOUTUBE"
                    : "DIRECT & REDIFFUSIONS"}
            </span>
            <h1>
              {!isDesktopWeb || showingLive
                ? "Vivez les cultes en direct"
                : displayedVideo?.title || "Vivez les cultes en direct"}
            </h1>
            <p>Retrouvez les célébrations et les prédications de l’Église Glorieuse du Christ.</p>
            {displayedVideo && isDesktopWeb ? (
              <button
                className="web-live-cover-action"
                type="button"
                onClick={() => setIsPlayingInCover(true)}
              >
                <Play size={17} aria-hidden="true" />
                {showingLive ? "Regarder le direct" : "Regarder maintenant"}
              </button>
            ) : (
              <a
                className="web-live-cover-action"
                href={displayedVideo ? "#live-featured-video" : live?.url || DEFAULT_CHANNEL_URL}
              >
                <Play size={17} aria-hidden="true" />
                {!isDesktopWeb
                  ? liveIsActive ? "Regarder le direct" : "Voir les prédications"
                  : "Ouvrir la chaîne YouTube"}
              </a>
            )}
          </div>}
          {isPlayingInCover && isDesktopWeb && (
            <button
              className="web-live-cover-close"
              type="button"
              aria-label="Fermer la vidéo et revenir à la couverture"
              onClick={() => setIsPlayingInCover(false)}
            >
              <X size={20} aria-hidden="true" />
            </button>
          )}
        </section>
      )}

      {isAndroidApp && (
        <nav className="native-live-tabs" aria-label="Contenu vidéo">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "live"}
            className={activeTab === "live" ? "is-active" : ""}
            onClick={() => setActiveTab("live")}
          >
            <Radio size={16} aria-hidden="true" />
            Direct
            {liveIsActive && <span className="native-live-tab-indicator" aria-label="En cours" />}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "videos"}
            className={activeTab === "videos" ? "is-active" : ""}
            onClick={() => setActiveTab("videos")}
          >
            <Play size={16} aria-hidden="true" />
            Prédications
          </button>
        </nav>
      )}

      {(!isAndroidApp || activeTab === "live") && !displayedVideo && (
        <a
          href={live?.url || DEFAULT_CHANNEL_URL}
          target="_blank"
          rel="noreferrer"
          style={{
            color: dark ? "#e5c978" : "#173b70",
            fontWeight: 700,
            marginTop: 8,
          }}
        >
          Ouvrir la chaîne YouTube
        </a>
      )}

      {displayedVideo
        && (isAndroidApp ? activeTab === "live" || activeTab === "videos" : !isDesktopWeb)
        && (
        <section
          id={isAndroidApp ? undefined : "live-featured-video"}
          className={isAndroidApp ? "native-live-featured" : "web-live-featured"}
        >
          {isAndroidApp && (
            <div className="native-live-featured-heading">
              <span className="native-live-featured-icon" aria-hidden="true">
                {activeTab === "live" && liveIsActive ? <Radio size={17} /> : <Play size={17} />}
              </span>
              <div>
                <span>{activeTab === "live" && liveIsActive ? "DIFFUSION EN COURS" : activeTab === "videos" ? "À REVOIR" : "À LA UNE"}</span>
                <h2>{displayedVideo.title}</h2>
              </div>
            </div>
          )}
          <div className={isAndroidApp ? `native-live-player${expandedVideo ? " is-expanded" : ""}` : undefined}>
            <div className={isAndroidApp ? "native-live-video-frame" : undefined} style={isAndroidApp ? undefined : { position: "relative", width: "100%", paddingTop: "56.25%" }}>
            <iframe
              src={`https://www.youtube.com/embed/${displayedVideo.id}?playsinline=1&rel=0&origin=${encodeURIComponent(window.location.origin)}`}
              title={displayedVideo.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              referrerPolicy="unsafe-url"
              loading={isAndroidApp || !isDesktopWeb ? "eager" : "lazy"}
              allowFullScreen
              className={isAndroidApp ? "native-live-iframe" : undefined}
              style={isAndroidApp ? undefined : {
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                border: 0,
                borderRadius: 14,
              }}
            />
            </div>
            {isAndroidApp && (
              <button
                type="button"
                className="native-live-expand"
                onClick={() => setExpandedVideo((expanded) => !expanded)}
                aria-label={expandedVideo ? "Réduire le lecteur vidéo" : "Agrandir le lecteur vidéo"}
                aria-pressed={expandedVideo}
              >
                {expandedVideo ? <Minimize2 size={19} /> : <Maximize2 size={19} />}
              </button>
            )}
          </div>
          {!isAndroidApp && (
            <h2 className="web-live-video-title">{displayedVideo.title}</h2>
          )}
        </section>
      )}

      {(!isAndroidApp || activeTab === "videos") && (
      <section className={isAndroidApp ? "native-live-library" : "web-live-library"}>
        <div className={isAndroidApp ? "native-live-library-heading" : "web-live-library-heading"}>
          <div>
            <h3 className={isAndroidApp ? undefined : "web-live-section-title"}>
              {isAndroidApp
                ? "Les prédications des 4 dimanches du mois"
                : isDesktopWeb ? "Rediffusions" : "Vidéos et événements de l’église"}
            </h3>
            {!isAndroidApp && isDesktopWeb && <span>LES VIDÉOS ET ÉVÉNEMENTS DE L’ÉGLISE</span>}
          </div>
          {isAndroidApp && <span>LES DERNIÈRES VIDÉOS</span>}
          {!isAndroidApp && isDesktopWeb && (
            <div className="web-live-carousel-controls">
              {showingLive === false && liveIsActive && (
                <button
                  type="button"
                  className="web-live-return-button"
                  onClick={() => {
                    setSelectedReplay(false);
                    setIsPlayingInCover(true);
                  }}
                >
                  Reprendre le direct
                </button>
              )}
            </div>
          )}
        </div>
        {videosLoading ? (
          <p>{isAndroidApp ? "Chargement des prédications…" : "Chargement des vidéos…"}</p>
        ) : displayedVideos.length === 0 ? (
          <p style={{ color: dark ? "#a1a1a6" : "#6e6e73" }}>
            {isAndroidApp
              ? "Aucune prédication récente n’a été trouvée."
              : "Aucune vidéo récente de l’église n’a été trouvée."}
          </p>
        ) : (
          <>
            {videosError && (
              <p role="alert" style={{ color: dark ? "#f0b4ad" : "#983e37" }}>
                {videosError}
              </p>
            )}
            {isAndroidApp ? (
              <div className="native-live-video-grid">{renderVideoCards(displayedVideos)}</div>
            ) : webVideoSections.map((section) => (
              <div className="web-live-video-section" key={section.id}>
                <div className="web-live-video-section-heading">
                  <h4>{section.title}</h4>
                  {isDesktopWeb && (
                    <div className="web-live-carousel-controls">
                      <button
                        type="button"
                        aria-label={`Vidéos précédentes : ${section.title}`}
                        onClick={() => replayCarouselRefs.current[section.id]?.scrollBy({ left: -320, behavior: "smooth" })}
                      >
                        <ChevronLeft size={20} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Vidéos suivantes : ${section.title}`}
                        onClick={() => replayCarouselRefs.current[section.id]?.scrollBy({ left: 320, behavior: "smooth" })}
                      >
                        <ChevronRight size={20} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
                <div
                  ref={(element) => {
                    replayCarouselRefs.current[section.id] = element;
                  }}
                  className="web-live-video-grid"
                >
                  {renderVideoCards(section.videos)}
                </div>
              </div>
            ))}
          </>
        )}
      </section>
      )}
    </div>
  );
};
export const Prayer = ({ dark }) => {
  return (
    <div
      style={{
        padding: "40px 20px",
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "60vh",
      }}
    >
      <div style={{ fontSize: 64, marginBottom: 16 }}>
        🙏
      </div>

      <h2
        style={{
          color: dark ? "#f0e6c8" : "#173b70",
          marginBottom: 8,
          fontSize: 22,
          fontWeight: 700,
        }}
      >
        Demande de priere
      </h2>

      <p
        style={{
          color: dark ? "#a1a1a6" : "#6e6e73",
          fontSize: 15,
          maxWidth: 450,
          lineHeight: 1.6,
          margin: 0,
        }}
      >
        Cette fonctionnalité est actuellement en cours de développement.
        Elle permettra bientôt de faire des demandes de priere.
      </p>

      <div
        style={{
          marginTop: 24,
          padding: "16px 24px",
          borderRadius: 12,
          background: dark ? "#2c2c2e" : "#f0f4fb",
          borderLeft: "4px solid #c9a84c",
          maxWidth: 450,
        }}
      >
        <p
          style={{
            margin: 0,
            color: dark ? "#e0d5b8" : "#2c3e6b",
            fontSize: 14,
            fontStyle: "italic",
          }}
        >
          🚧 Cette section sera disponible dans une prochaine mise à jour.
        </p>
      </div>
    </div>
  );
};