import { createElement, useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";
import { FaFacebookF, FaSms, FaWhatsapp } from "react-icons/fa";
import { SiGmail } from "react-icons/si";
import logo from "../assets/logoNew-transparent.png";
import {
  MONTHLY_APP_SHARE_UPDATED_EVENT,
  recordMonthlyAppShare,
} from "../services/monthlyShareStats.js";
import { getWriteOnGroupDuration, useWriteOnCarousel } from "./writeOnCarousel.js";
import { WriteOnText } from "./WriteOnText.jsx";
import "./Invitation.css";

const DAILY_SHARE_KEY = "egc_invitation_daily_share";
const DAILY_SHARE_GOAL = 3;

function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function readDailyShareCount() {
  const saved = window.localStorage.getItem(DAILY_SHARE_KEY);
  if (!saved) return 0;

  const progress = JSON.parse(saved);
  if (progress.date !== getLocalDateKey()) return 0;
  if (!Number.isInteger(progress.count) || progress.count < 0) {
    throw new Error("Le compteur quotidien de partage est invalide.");
  }
  return Math.min(progress.count, DAILY_SHARE_GOAL);
}

function loadDailyProgress() {
  try {
    return { count: readDailyShareCount(), error: "" };
  } catch (error) {
    console.error("Impossible de lire la progression quotidienne des partages :", error);
    return {
      count: 0,
      error: "Le suivi quotidien n’est pas disponible sur cet appareil.",
    };
  }
}

export default function Invitation({ dark }) {
  if (Capacitor.getPlatform() === "android") {
    return <AndroidInvitation dark={dark} />;
  }
  return <WebInvitation dark={dark} />;
}

function AndroidInvitation({ dark }) {
  const downloadUrl = import.meta.env.VITE_APP_DOWNLOAD_URL
    || "https://egliseglorieuseduchrist2.up.railway.app";
  const invitationMessage = `Bonjour ! Je t'invite à découvrir l'application de l'Église Glorieuse du Christ (EGC). Retrouve-la ici : ${downloadUrl}`;
  const subject = "Découvre l’application EGC";
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(invitationMessage)}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(downloadUrl)}&quote=${encodeURIComponent(invitationMessage)}`;
  const messageUrl = `sms:?body=${encodeURIComponent(invitationMessage)}`;
  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(invitationMessage)}`;
  const shareOptions = [
    { id: "whatsapp", label: "WhatsApp", href: whatsappUrl, icon: FaWhatsapp },
    { id: "facebook", label: "Facebook", href: facebookUrl, icon: FaFacebookF },
    { id: "message", label: "Message", href: messageUrl, icon: FaSms },
    { id: "gmail", label: "Gmail", href: gmailUrl, icon: SiGmail },
  ];

  const [dailyProgress, setDailyProgress] = useState(loadDailyProgress);
  const [activeSlide, setActiveSlide] = useState(0);
  const [shareAttempted, setShareAttempted] = useState(false);
  const [shareReturned, setShareReturned] = useState(false);
  const shareAwaitingReturn = useRef(false);
  const shareLeftApp = useRef(false);
  const { count: shareCount, error: trackingError } = dailyProgress;

  useEffect(() => {
    let timer;
    const scheduleMidnightReset = () => {
      const now = new Date();
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = window.setTimeout(() => {
        try {
          window.localStorage.setItem(
            DAILY_SHARE_KEY,
            JSON.stringify({ date: getLocalDateKey(), count: 0 }),
          );
          setDailyProgress({ count: 0, error: "" });
          shareAwaitingReturn.current = false;
          shareLeftApp.current = false;
          setShareAttempted(false);
          setShareReturned(false);
        } catch (error) {
          console.error("Impossible de réinitialiser la progression quotidienne :", error);
          setDailyProgress((current) => ({
            ...current,
            error: "Le suivi quotidien n’a pas pu être réinitialisé.",
          }));
        }
        scheduleMidnightReset();
      }, Math.max(1000, tomorrow.getTime() - now.getTime()));
    };

    scheduleMidnightReset();
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const markShareAppLeft = () => {
      if (shareAwaitingReturn.current) {
        shareLeftApp.current = true;
      }
    };
    const markShareAppReturned = () => {
      if (
        document.visibilityState === "visible"
        && shareAwaitingReturn.current
        && shareLeftApp.current
      ) {
        shareAwaitingReturn.current = false;
        shareLeftApp.current = false;
        setShareReturned(true);
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        markShareAppLeft();
      } else {
        markShareAppReturned();
      }
    };

    window.addEventListener("blur", markShareAppLeft);
    window.addEventListener("focus", markShareAppReturned);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("blur", markShareAppLeft);
      window.removeEventListener("focus", markShareAppReturned);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const confirmOneShare = () => {
    if (shareCount >= DAILY_SHARE_GOAL || !shareReturned) return;

    const nextCount = shareCount + 1;
    try {
      window.localStorage.setItem(
        DAILY_SHARE_KEY,
        JSON.stringify({ date: getLocalDateKey(), count: nextCount }),
      );
      setDailyProgress({ count: nextCount, error: "" });
      setShareAttempted(false);
      setShareReturned(false);
    } catch (error) {
      console.error("Impossible d’enregistrer la progression quotidienne :", error);
      setDailyProgress((current) => ({
        ...current,
        error: "Votre partage n’a pas pu être enregistré. Réessayez.",
      }));
      return;
    }

    try {
      recordMonthlyAppShare();
      window.dispatchEvent(new Event(MONTHLY_APP_SHARE_UPDATED_EVENT));
    } catch (error) {
      console.error("Impossible d’enregistrer le cumul mensuel des partages :", error);
      setDailyProgress((current) => ({
        ...current,
        error: "Le partage est confirmé, mais le total mensuel n’a pas pu être mis à jour.",
      }));
    }
  };

  const startShare = () => {
    shareAwaitingReturn.current = true;
    shareLeftApp.current = false;
    setShareAttempted(true);
    setShareReturned(false);
  };

  const remainingShares = DAILY_SHARE_GOAL - shareCount;
  const progressMessage = shareCount === 0
    ? "Aujourd’hui, tu n’as pas encore partagé l’application EGC. Qu’attends-tu ?"
    : shareCount >= DAILY_SHARE_GOAL
      ? "Mission terminée ! Merci de contribuer à l’œuvre de Dieu. Rendez-vous demain."
      : `Plus que ${remainingShares} ${remainingShares === 1 ? "personne" : "personnes"} à inviter aujourd’hui !`;
  const activeMessage = activeSlide === 0
    ? {
      title: "Fais connaître EGC à tes contacts",
      description: "Partage l’application et invite tes proches à découvrir l’Église Glorieuse du Christ.",
    }
    : {
      title: progressMessage,
      description: shareCount >= DAILY_SHARE_GOAL
        ? "Ton objectif de partage du jour est atteint."
        : "Chaque confirmation compte une personne. Reviens ici après l’envoi pour mettre ta progression à jour.",
    };
  const activeMessageCopy = [
    { text: "ÉGLISE GLORIEUSE DU CHRIST", delay: 0 },
    { text: activeMessage.title, delay: 140 },
    { text: activeMessage.description, delay: 320 },
  ];
  const isInvitationMessageWriting = useWriteOnCarousel(
    [activeSlide, shareCount, ...activeMessageCopy.map(({ text }) => text)].join("|"),
    getWriteOnGroupDuration(activeMessageCopy),
  );

  useEffect(() => {
    if (isInvitationMessageWriting) return undefined;

    const timer = window.setInterval(() => {
        setActiveSlide((current) => (current + 1) % 2);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [isInvitationMessageWriting]);

  return (
    <main className={`invitation-page${dark ? " is-dark" : ""}`}>
      <div className="invitation-content">
        <section className="invitation-carousel" aria-label="Invitation EGC">
          <div className="invitation-carousel-decoration invitation-carousel-decoration-one" aria-hidden="true" />
          <div className="invitation-carousel-decoration invitation-carousel-decoration-two" aria-hidden="true" />
          <img className="invitation-logo" src={logo} alt="Logo de l’Église Glorieuse du Christ" />

          <div className="invitation-slide" aria-live="polite">
            <div
              key={`${activeSlide}-${shareCount}`}
              className="invitation-slide-copy"
            >
              <span className="invitation-eyebrow">
                <WriteOnText text="ÉGLISE GLORIEUSE DU CHRIST" />
              </span>
              <h1><WriteOnText text={activeMessage.title} delay={140} /></h1>
              <p><WriteOnText text={activeMessage.description} delay={320} /></p>
            </div>
          </div>

          <div className="invitation-carousel-controls" aria-label="Navigation du carrousel">
            <button
              type="button"
              className="invitation-carousel-arrow"
              aria-label="Message précédent"
              disabled={isInvitationMessageWriting}
              onClick={() => setActiveSlide((current) => (current + 1) % 2)}
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <div className="invitation-carousel-dots">
              {[0, 1].map((slide) => (
                <button
                  key={slide}
                  type="button"
                  className={`invitation-carousel-dot${activeSlide === slide ? " is-active" : ""}`}
                  aria-label={`Afficher le message ${slide + 1}`}
                  aria-pressed={activeSlide === slide}
                  disabled={isInvitationMessageWriting}
                  onClick={() => setActiveSlide(slide)}
                />
              ))}
            </div>
            <button
              type="button"
              className="invitation-carousel-arrow"
              aria-label="Message suivant"
              disabled={isInvitationMessageWriting}
              onClick={() => setActiveSlide((current) => (current + 1) % 2)}
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        </section>

        <section className="invitation-share-panel" aria-labelledby="invitation-share-title">
          <div className="invitation-section-heading">
            <div>
              <span className="invitation-section-kicker">PARTAGE TON INVITATION</span>
              <h2 id="invitation-share-title">Choisis un moyen de partage</h2>
            </div>
            <div className="invitation-daily-count" aria-label={`${shareCount} partages confirmés sur 3 aujourd’hui`}>
              <strong>{shareCount}<span>/{DAILY_SHARE_GOAL}</span></strong>
              <small>aujourd’hui</small>
            </div>
          </div>

          <div className="invitation-share-grid">
            {shareOptions.map((option) => (
              <a
                key={option.id}
                className={`invitation-share-button is-${option.id}`}
                href={option.href}
                target={option.id === "message" ? undefined : "_blank"}
                rel={option.id === "message" ? undefined : "noopener noreferrer"}
                onClick={startShare}
              >
                {createElement(option.icon, { size: 22, "aria-hidden": true })}
                <span>{option.label}</span>
              </a>
            ))}
          </div>

          <p className="invitation-confirmation-hint">
            {shareAttempted && !shareReturned
              ? "Reviens dans l’application après ton partage pour confirmer une personne."
              : "Après chaque envoi, reviens ici et confirme une personne à la fois."}
          </p>
          <p className="invitation-confirmation-limit">
            Le bouton s’active à ton retour. Android ne permet pas à EGC de vérifier l’envoi réel.
          </p>

          {shareCount < DAILY_SHARE_GOAL ? (
            <button
              type="button"
              className="invitation-confirm-button"
              onClick={confirmOneShare}
              disabled={!shareReturned}
            >
              {shareReturned && <Check size={18} aria-hidden="true" />}
              {shareReturned
                ? "J’ai envoyé à une personne"
                : shareAttempted
                  ? "Reviens ici pour confirmer"
                  : "Partage d’abord pour confirmer"}
            </button>
          ) : (
            <div className="invitation-complete" role="status">
              <Check size={18} aria-hidden="true" />
              Mission du jour accomplie
            </div>
          )}

          {trackingError && <p className="invitation-error" role="alert">{trackingError}</p>}

          <div className="invitation-progress-track" aria-label={`Progression : ${shareCount} sur ${DAILY_SHARE_GOAL}`}>
            {[0, 1, 2].map((step) => (
              <span
                key={step}
                className={`invitation-progress-segment${step < shareCount ? " is-complete" : ""}`}
              />
            ))}
          </div>

          <a className="invitation-download-link" href={downloadUrl} target="_blank" rel="noopener noreferrer">
            Lien de téléchargement de l’application
          </a>
        </section>
      </div>
    </main>
  );
}

function WebInvitation({ dark }) {
  const downloadUrl = import.meta.env.VITE_APP_DOWNLOAD_URL
    || "https://egliseglorieuseduchrist2.up.railway.app";
  const invitationMessage = `Bonjour ! Je t'invite à découvrir l'application de l'Église Glorieuse du Christ (EGC). Retrouve-la ici : ${downloadUrl}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(invitationMessage)}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(downloadUrl)}&quote=${encodeURIComponent(invitationMessage)}`;
  const messageUrl = `sms:?body=${encodeURIComponent(invitationMessage)}`;
  const emailUrl = `mailto:?subject=${encodeURIComponent("Découvre l’application EGC")}&body=${encodeURIComponent(invitationMessage)}`;

  const colors = {
    background: dark ? "#242426" : "#ffffff",
    text: dark ? "#f5f5f7" : "#173b70",
    muted: dark ? "#a1a1a6" : "#6e6e73",
    border: dark ? "#38383a" : "#d2d2d7",
  };

  return (
    <main
      style={{
        minHeight: "100%",
        display: "grid",
        placeItems: "center",
        padding: "24px 8px 100px",
      }}
    >
      <section
        style={{
          width: "100%",
          maxWidth: 440,
          padding: 24,
          borderRadius: 20,
          background: colors.background,
          color: colors.text,
          border: `1px solid ${colors.border}`,
          textAlign: "center",
          boxShadow: "0 8px 24px rgba(26,39,68,0.08)",
        }}
      >
        <div aria-hidden="true" style={{ fontSize: 44, marginBottom: 12 }}>
          💬
        </div>
        <h1 style={{ margin: "0 0 12px", fontSize: 24 }}>
          Invitez vos proches
        </h1>
        <p style={{ color: colors.muted, lineHeight: 1.6, margin: "0 0 20px" }}>
          Partagez l’application EGC avec vos proches par WhatsApp, Facebook,
          message ou e-mail.
        </p>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: 10,
          }}
        >
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={shareButtonStyle("#25D366")}
          >
            WhatsApp
          </a>
          <a
            href={facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={shareButtonStyle("#1877F2")}
          >
            Facebook
          </a>
          <a href={messageUrl} style={shareButtonStyle("#173b70")}>
            Message
          </a>
          <a href={emailUrl} style={shareButtonStyle("#c9a84c", "#17233b")}>
            E-mail
          </a>
        </div>
        <p
          style={{
            color: colors.muted,
            fontSize: 12,
            lineHeight: 1.5,
            margin: "18px 0 0",
            overflowWrap: "anywhere",
          }}
        >
          Lien partagé : {downloadUrl}
        </p>
      </section>
    </main>
  );
}

function shareButtonStyle(background, color = "#ffffff") {
  return {
    display: "inline-flex",
    minWidth: 0,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    padding: "0 12px",
    borderRadius: 12,
    background,
    color,
    fontSize: 14,
    fontWeight: 700,
    textDecoration: "none",
  };
}
