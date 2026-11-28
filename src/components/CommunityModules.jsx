import { useEffect, useRef, useState } from "react";
import { Headphones, Mic, Quote, Send, Square, Trash2 } from "lucide-react";
import { API_URL } from "../services/apiConfig.js";
import egcLogo from "../assets/logoNew-transparent.png";
import "./TestimonyLibrary.css";

const cardStyle = (dark) => ({
  width: "100%",
  maxWidth: 760,
  padding: 24,
  border: `1px solid ${dark ? "#35445a" : "#dce3ef"}`,
  borderRadius: 22,
  background: dark ? "#1b2636" : "#fff",
  boxSizing: "border-box",
});

const inputStyle = (dark) => ({
  width: "100%",
  minHeight: 46,
  padding: "11px 13px",
  border: `1px solid ${dark ? "#35445a" : "#d8e0ed"}`,
  borderRadius: 12,
  background: dark ? "#101722" : "#f7f9fc",
  color: dark ? "#f3f6fb" : "#173b70",
  boxSizing: "border-box",
});

export function PrayerRequest({ dark }) {
  const [anonymous, setAnonymous] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [request, setRequest] = useState("");
  const [message, setMessage] = useState("");

  const submit = async (event) => {
    event.preventEvent?.();
    event.preventDefault();
    setMessage("");
    try {
      const response = await fetch(`${API_URL}/api/prayers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ anonymous, name, phone, request }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Envoi impossible.");
      setName("");
      setPhone("");
      setRequest("");
      setMessage("Votre demande a été transmise à l’équipe de prière.");
    } catch (error) {
      setMessage(error.message || "Impossible d’envoyer votre demande.");
    }
  };

  return (
    <main style={{ minHeight: "70vh", padding: "40px 18px", display: "grid", placeItems: "center" }}>
      <form onSubmit={submit} style={cardStyle(dark)}>
        <span style={{ color: "#b49645", fontWeight: 800, fontSize: 11, letterSpacing: "0.14em" }}>SOUTIEN SPIRITUEL</span>
        <h1 style={{ margin: "8px 0", color: dark ? "#fff" : "#173b70" }}>Demande de prière</h1>
        <p style={{ color: dark ? "#c0cad8" : "#6e6e73", lineHeight: 1.7 }}>
          Confiez-nous votre besoin. Votre demande est traitée avec bienveillance.
        </p>
        <label style={{ display: "flex", gap: 10, alignItems: "center", margin: "18px 0" }}>
          <input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} />
          Envoyer anonymement
        </label>
        {!anonymous && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginBottom: 12 }}>
            <input style={inputStyle(dark)} placeholder="Nom" value={name} onChange={(event) => setName(event.target.value)} />
            <input style={inputStyle(dark)} placeholder="Téléphone" value={phone} onChange={(event) => setPhone(event.target.value)} />
          </div>
        )}
        <textarea
          required
          minLength={5}
          maxLength={3000}
          rows={6}
          style={{ ...inputStyle(dark), resize: "vertical", marginBottom: 14 }}
          placeholder="Quelle prière souhaitez-vous partager ?"
          value={request}
          onChange={(event) => setRequest(event.target.value)}
        />
        <button type="submit" style={{ minHeight: 46, width: "100%", border: 0, borderRadius: 12, background: "#c9a84c", color: "#17233b", fontWeight: 800 }}>
          Envoyer ma demande
        </button>
        {message && <p role="status" style={{ marginBottom: 0, color: dark ? "#e5c978" : "#173b70" }}>{message}</p>}
      </form>
    </main>
  );
}

export function TestimonyLibrary({ dark, native = false }) {
  const [items, setItems] = useState([]);
  const [title, setTitle] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState("");
  const [loadError, setLoadError] = useState("");
  const [recordingError, setRecordingError] = useState("");
  const [audioFile, setAudioFile] = useState(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recording, setRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const recordingStartedAtRef = useRef(0);
  const audioChunksRef = useRef([]);
  const maxAudioBytes = 12 * 1024 * 1024;
  const maxRecordingSeconds = 180;

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/api/testimonies`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Chargement impossible.");
        if (active) setItems(data);
      })
      .catch((error) => {
        if (active) setLoadError(error.message || "Impossible de charger les témoignages.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!audioFile) {
      setAudioUrl("");
      return undefined;
    }
    const url = URL.createObjectURL(audioFile);
    setAudioUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [audioFile]);

  useEffect(() => () => {
    if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => {
    if (!recording) return undefined;
    const timer = window.setInterval(() => {
      const seconds = Math.floor((Date.now() - recordingStartedAtRef.current) / 1000);
      setElapsedSeconds(seconds);
      if (seconds >= maxRecordingSeconds && mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [recording]);

  const startRecording = async () => {
    setRecordingError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setRecordingError("L’enregistrement audio n’est pas pris en charge sur cet appareil.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/ogg;codecs=opus",
        "audio/mp4",
      ].find((type) => MediaRecorder.isTypeSupported?.(type));
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        setRecordingError("L’enregistrement a échoué. Vérifiez l’accès au microphone puis réessayez.");
      };
      recorder.onstop = () => {
        const contentType = recorder.mimeType || audioChunksRef.current[0]?.type || "audio/webm";
        const recordingBlob = new Blob(audioChunksRef.current, { type: contentType });
        if (recordingBlob.size === 0) {
          setRecordingError("Aucun son n’a été enregistré. Réessayez.");
        } else if (recordingBlob.size > maxAudioBytes) {
          setRecordingError("L’enregistrement dépasse la limite de 12 Mo.");
        } else {
          const baseType = contentType.split(";")[0];
          const extension = baseType === "audio/mp4"
            ? "m4a"
            : baseType === "audio/mpeg"
              ? "mp3"
              : baseType.split("/")[1] || "webm";
          setAudioFile(new File([recordingBlob], `temoignage-${Date.now()}.${extension}`, {
            type: contentType,
          }));
        }
        audioChunksRef.current = [];
        mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        setRecording(false);
      };
      mediaRecorderRef.current = recorder;
      recordingStartedAtRef.current = Date.now();
      setElapsedSeconds(0);
      setAudioFile(null);
      recorder.start(1000);
      setRecording(true);
    } catch (error) {
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
      setRecordingError(error.name === "NotAllowedError"
        ? "Autorisez l’accès au microphone pour enregistrer votre témoignage."
        : error.message || "Impossible de démarrer l’enregistrement.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
  };

  const submit = async (event) => {
    event.preventDefault();
    setStatus("");
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("title", title);
      formData.append("message", message);
      formData.append("anonymous", String(anonymous));
      formData.append("consent", String(consent));
      if (audioFile) formData.append("audio", audioFile, audioFile.name);
      const response = await fetch(`${API_URL}/api/testimonies`, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Envoi impossible.");
      setTitle("");
      setName("");
      setMessage("");
      setAnonymous(false);
      setConsent(false);
      setAudioFile(null);
      setStatus("Merci. Votre témoignage sera publié après validation.");
    } catch (error) {
      setStatus(error.message || "Impossible d’envoyer le témoignage.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className={`testimony-page${native ? " is-native" : ""}${dark ? " is-dark" : ""}`}>
      <div className="testimony-layout">
        <header className="testimony-hero">
          {native ? (
            <div className="testimony-hero-brand">
              <img className="testimony-brand-logo" src={egcLogo} alt="Logo de l’Église Glorieuse du Christ" />
              <div>
                <span className="testimony-eyebrow"><Quote size={14} aria-hidden="true" /> TÉMOIGNAGES</span>
                <h1>Ce que Dieu accomplit</h1>
              </div>
            </div>
          ) : (
            <>
              <span className="testimony-eyebrow"><Quote size={14} aria-hidden="true" /> TÉMOIGNAGES</span>
              <h1>Ce que Dieu accomplit</h1>
            </>
          )}
          <p>
            Des histoires de foi, d’espérance et de transformation au sein de notre
            {native ? " communauté." : " communauté EGC."}
          </p>
        </header>

        <section className="testimony-library" aria-labelledby="testimony-library-heading">
          <div className="testimony-section-heading">
            <div className="testimony-section-icon"><Headphones size={19} aria-hidden="true" /></div>
            <div>
              <span className="testimony-section-kicker">LA COMMUNAUTÉ TÉMOIGNE</span>
              <h2 id="testimony-library-heading">Histoires partagées</h2>
            </div>
          </div>
          {isLoading && <p className="testimony-empty">Chargement des témoignages…</p>}
          {loadError && <p className="testimony-alert" role="alert">{loadError}</p>}
          {!isLoading && !loadError && items.length === 0 && (
            <p className="testimony-empty">Aucun témoignage publié pour le moment. Votre histoire peut être la première.</p>
          )}
          {items.length > 0 && (
            <div className="testimony-grid">
              {items.map((item) => (
                <article key={item.id} className="testimony-story-card">
                  <span className="testimony-quote-mark" aria-hidden="true">“</span>
                  <h3>{item.title}</h3>
                  {item.message && <p>{item.message}</p>}
                  {item.audioUrl && (
                    <audio
                      className="testimony-audio-player"
                      controls
                      preload="none"
                      src={`${API_URL}${item.audioUrl}`}
                    >
                      Votre navigateur ne prend pas en charge la lecture audio.
                    </audio>
                  )}
                  <div className="testimony-story-meta">
                    <span>{item.name || "Communauté EGC"}</span>
                    {item.createdAt && <time>{new Date(`${item.createdAt.replace(" ", "T")}Z`).toLocaleDateString("fr-FR")}</time>}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <form className="testimony-form-card" onSubmit={submit}>
          <div className="testimony-form-heading">
            <div className="testimony-form-icon"><Mic size={20} aria-hidden="true" /></div>
            <div>
              <span className="testimony-section-kicker">VOTRE HISTOIRE COMPTE</span>
              <h2>Partager votre témoignage</h2>
              <p>Écrivez votre récit ou enregistrez-le directement depuis votre téléphone.</p>
            </div>
          </div>

          <div className="testimony-form-grid">
            <label className="testimony-field">
              <span>Votre nom <small>(facultatif)</small></span>
              <input
                maxLength={120}
                placeholder={anonymous ? "Nom visible par l’administration" : "Votre nom"}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <label className="testimony-field">
              <span>Titre du témoignage</span>
              <input
                required
                minLength={3}
                maxLength={160}
                placeholder="Donnez un titre à votre histoire"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </label>
          </div>

          <label className="testimony-field testimony-message-field">
            <span>Votre récit <small>(écrit ou audio)</small></span>
            <textarea
              required={!audioFile}
              minLength={audioFile ? 0 : 10}
              maxLength={5000}
              rows={5}
              placeholder="Racontez ce que Dieu a accompli..."
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
          </label>

          <div className="testimony-recording-box">
            <div className="testimony-recording-copy">
              <span className="testimony-recording-icon"><Mic size={18} aria-hidden="true" /></span>
              <span>
                <strong>Ajouter un enregistrement audio</strong>
                <small>Durée maximale : 3 minutes · Fichier limité à 12 Mo</small>
              </span>
            </div>
            {audioUrl ? (
              <div className="testimony-audio-preview">
                <audio controls preload="metadata" src={audioUrl}>
                  Votre navigateur ne prend pas en charge la lecture audio.
                </audio>
                <button
                  type="button"
                  className="testimony-remove-audio"
                  onClick={() => {
                    setAudioFile(null);
                    setRecordingError("");
                  }}
                  aria-label="Supprimer l’enregistrement"
                  title="Supprimer l’enregistrement"
                >
                  <Trash2 size={17} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                className={`testimony-record-button${recording ? " is-recording" : ""}`}
                onClick={recording ? stopRecording : startRecording}
              >
                {recording
                  ? <><Square size={15} fill="currentColor" aria-hidden="true" /> Arrêter · {`${Math.floor(elapsedSeconds / 60).toString().padStart(2, "0")}:${(elapsedSeconds % 60).toString().padStart(2, "0")}`}</>
                  : <><Mic size={17} aria-hidden="true" /> Enregistrer un audio</>}
              </button>
            )}
            {recordingError && <p className="testimony-alert" role="alert">{recordingError}</p>}
          </div>

          <label className="testimony-anonymous-option">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(event) => setAnonymous(event.target.checked)}
            />
            <span className="testimony-checkbox-mark" aria-hidden="true" />
            <span>
              <strong>Publier anonymement</strong>
              <small>Votre nom restera visible uniquement par l’équipe d’administration.</small>
            </span>
          </label>

          <label className="testimony-consent-option">
            <input
              required
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
            />
            <span>J’autorise la publication de mon témoignage après modération.</span>
          </label>

          <button className="testimony-submit-button" type="submit" disabled={isSubmitting || recording}>
            <Send size={17} aria-hidden="true" />
            {isSubmitting ? "Envoi en cours…" : "Envoyer mon témoignage"}
          </button>
          {status && <p className="testimony-submit-status" role="status">{status}</p>}
        </form>
      </div>
    </main>
  );
}

export function ImpactGroups({ dark }) {
  const [groups, setGroups] = useState([]);
  const [area, setArea] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/api/impact-groups`)
      .then((response) => response.ok ? response.json() : [])
      .then(setGroups)
      .catch(() => setGroups([]));
  }, []);

  const visible = groups.filter((group) => group.area.toLowerCase().includes(area.trim().toLowerCase()));

  return (
    <main style={{ minHeight: "70vh", padding: "40px 18px" }}>
      <div style={{ maxWidth: 980, margin: "0 auto" }}>
        <span style={{ color: "#b49645", fontWeight: 800, fontSize: 11, letterSpacing: "0.14em" }}>COMMUNAUTÉ</span>
        <h1 style={{ color: dark ? "#fff" : "#173b70", fontSize: "clamp(30px, 6vw, 48px)", margin: "8px 0 18px" }}>Famille EGC</h1>
        <input style={{ ...inputStyle(dark), maxWidth: 420, marginBottom: 18 }} placeholder="Rechercher un quartier…" value={area} onChange={(event) => setArea(event.target.value)} />
        {visible.length === 0 ? (
          <p style={{ color: dark ? "#c0cad8" : "#6e6e73" }}>Aucune famille n’est enregistrée pour cette recherche.</p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 14 }}>
            {visible.map((group) => (
              <article key={group.id} style={{ ...cardStyle(dark), padding: 20 }}>
                <h2 style={{ marginTop: 0, color: dark ? "#fff" : "#173b70" }}>{group.name}</h2>
                <p>{group.area}</p>
                {group.schedule && <p>{group.schedule}</p>}
                {group.leader && <small>Responsable : {group.leader}</small>}
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

export function SearchPage({ dark }) {
  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get("q") || "");
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    fetch(`${API_URL}/api/annonces`)
      .then((response) => response.ok ? response.json() : [])
      .then(setAnnouncements)
      .catch(() => setAnnouncements([]));
  }, []);

  const normalizedQuery = query.trim().toLowerCase();
  const results = normalizedQuery
    ? announcements.filter((item) =>
      [item.title, item.type, item.lieu, item.orateur, item.contenu]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(normalizedQuery)),
    )
    : announcements;

  return (
    <main style={{ minHeight: "70vh", padding: "40px 18px" }}>
      <div style={{ maxWidth: 980, margin: "0 auto" }}>
        <span style={{ color: "#b49645", fontWeight: 800, fontSize: 11, letterSpacing: "0.14em" }}>RECHERCHE</span>
        <h1 style={{ color: dark ? "#fff" : "#173b70", fontSize: "clamp(30px, 6vw, 48px)", margin: "8px 0 18px" }}>Trouver une ressource</h1>
        <input
          style={{ ...inputStyle(dark), maxWidth: 620, marginBottom: 18 }}
          placeholder="Sermon, thème, orateur, événement…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div style={{ display: "grid", gap: 12 }}>
          {results.map((item) => (
            <article key={item.id} style={{ ...cardStyle(dark), padding: 18 }}>
              <small style={{ color: "#b49645", fontWeight: 800 }}>{item.type}</small>
              <h2 style={{ margin: "5px 0", color: dark ? "#fff" : "#173b70" }}>{item.title}</h2>
              <p style={{ color: dark ? "#c0cad8" : "#6e6e73" }}>{item.contenu}</p>
            </article>
          ))}
          {results.length === 0 && (
            <p style={{ color: dark ? "#c0cad8" : "#6e6e73" }}>Aucun résultat pour cette recherche.</p>
          )}
        </div>
      </div>
    </main>
  );
}

export function VisitorJourney({ dark }) {
  const steps = [
    ["Découvrir", "Rencontrez l’église et comprenez notre vision."],
    ["Grandir", "Rejoignez la famille EGC et approfondissez votre foi par la lecture biblique."],
    ["Servir", "Identifiez vos dons et rejoignez une équipe."],
  ];

  return (
    <main style={{ minHeight: "70vh", padding: "40px 18px", display: "grid", placeItems: "center" }}>
      <section style={{ ...cardStyle(dark), maxWidth: 980 }}>
        <span style={{ color: "#b49645", fontWeight: 800, fontSize: 11, letterSpacing: "0.14em" }}>NOUVEAU CHEZ NOUS</span>
        <h1 style={{ color: dark ? "#fff" : "#173b70", fontSize: "clamp(30px, 6vw, 48px)", margin: "8px 0 24px" }}>Votre parcours d’intégration</h1>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
          {steps.map(([title, description], index) => (
            <article key={title} style={{ padding: 20, borderRadius: 17, border: `1px solid ${dark ? "#35445a" : "#dce3ef"}` }}>
              <strong style={{ color: "#c9a84c", fontSize: 24 }}>0{index + 1}</strong>
              <h2 style={{ color: dark ? "#fff" : "#173b70" }}>{title}</h2>
              <p style={{ color: dark ? "#c0cad8" : "#6e6e73", lineHeight: 1.65 }}>{description}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
