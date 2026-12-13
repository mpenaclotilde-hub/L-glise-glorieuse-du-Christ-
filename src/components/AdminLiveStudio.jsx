import { useCallback, useEffect, useRef, useState } from "react";
import { Room, RoomEvent } from "livekit-client";
import {
  Camera,
  CircleStop,
  Eye,
  EyeOff,
  MessageCircle,
  Radio,
  RefreshCw,
  Video,
} from "lucide-react";
import { API_URL } from "../services/apiConfig.js";

const LIVE_COMMENT_TOPIC = "egc.live.comment";
const LIVE_COMMENT_MAX_PAYLOAD_BYTES = 2048;
const LIVE_COMMENT_MAX_LENGTH = 240;
const LIVE_COMMENT_HISTORY_LIMIT = 30;

const LIVE_RESOLUTIONS = {
  "1080p": { width: 1920, height: 1080 },
  "720p": { width: 1280, height: 720 },
  "480p": { width: 854, height: 480 },
  "360p": { width: 640, height: 360 },
  "320p": { width: 568, height: 320 },
};

async function parseResponse(response) {
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.message || "La demande a échoué.");
    error.status = response.status;
    throw error;
  }
  return data;
}

export default function AdminLiveStudio({
  token,
  active,
  onSessionExpired,
}) {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [resolution, setResolution] = useState("720p");
  const [cameras, setCameras] = useState([]);
  const [cameraId, setCameraId] = useState("");
  const [busy, setBusy] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [liveComments, setLiveComments] = useState([]);
  const previewRef = useRef(null);
  const roomRef = useRef(null);
  const videoTrackRef = useRef(null);
  const youtube = status?.youtube;
  const privateLive = status?.privateLive;
  const authorizedMembers = privateLive?.authorizedMembers || [];

  const request = useCallback(async (path, method = "GET", body) => {
    const response = await fetch(`${API_URL}/api/admin/live${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    try {
      return await parseResponse(response);
    } catch (requestError) {
      if (requestError.status === 401) onSessionExpired();
      throw requestError;
    }
  }, [token, onSessionExpired]);

  const refreshStatus = useCallback(async () => {
    try {
      const data = await request("");
      setStatus(data);
      setError("");
    } catch (requestError) {
      console.error("Admin live status load failed:", requestError);
      setError(requestError.message || "Impossible de charger le direct.");
    }
  }, [request]);

  useEffect(() => {
    if (!active) return undefined;
    void refreshStatus();
    const timer = window.setInterval(refreshStatus, 15000);
    return () => window.clearInterval(timer);
  }, [active, refreshStatus]);

  useEffect(() => {
    if (!active || !navigator.mediaDevices?.enumerateDevices) return undefined;
    let cancelled = false;
    navigator.mediaDevices.enumerateDevices().then((devices) => {
      if (cancelled) return;
      const videoInputs = devices.filter((device) => device.kind === "videoinput");
      setCameras(videoInputs);
      setCameraId((current) => current || videoInputs[0]?.deviceId || "");
    }).catch((deviceError) => {
      console.error("Unable to list available cameras:", deviceError);
      setError("Impossible de détecter les caméras de cet appareil.");
    });
    return () => {
      cancelled = true;
    };
  }, [active]);

  useEffect(() => () => {
    void roomRef.current?.disconnect();
  }, []);

  useEffect(() => {
    const track = videoTrackRef.current;
    const video = previewRef.current;
    if (!publishing || !track || !video) return undefined;
    track.attach(video);
    return () => track.detach(video);
  }, [publishing, privateLive?.actif]);

  const connectPublisher = async (serverUrl, accessToken, targetResolution) => {
    const room = new Room({ adaptiveStream: true, dynacast: true });
    setLiveComments([]);
    room.on(RoomEvent.DataReceived, (payload, participant, _kind, topic) => {
      if (topic !== LIVE_COMMENT_TOPIC || payload.byteLength > LIVE_COMMENT_MAX_PAYLOAD_BYTES) {
        return;
      }

      let message;
      try {
        message = JSON.parse(new TextDecoder().decode(payload));
      } catch (parseError) {
        console.warn("Ignoring malformed private live comment packet:", parseError);
        return;
      }
      if (
        !message
        || typeof message !== "object"
        || Array.isArray(message)
        || message.type !== "comment"
        || typeof message.text !== "string"
      ) {
        return;
      }

      const text = message.text.trim();
      if (!text || text.length > LIVE_COMMENT_MAX_LENGTH) return;
      const id = typeof message.id === "string"
          && message.id.length > 0
          && message.id.length <= 100
        ? message.id
        : `${participant?.identity || "member"}-${Date.now()}`;
      const sender = participant?.name?.trim() || "Membre";
      setLiveComments((current) => {
        if (current.some((comment) => comment.id === id)) return current;
        return [
          { id, sender, text, receivedAt: new Date().toISOString() },
          ...current,
        ].slice(0, LIVE_COMMENT_HISTORY_LIMIT);
      });
    });
    try {
      await room.connect(serverUrl, accessToken);
      const publication = await room.localParticipant.setCameraEnabled(true, {
        deviceId: cameraId || undefined,
        resolution: LIVE_RESOLUTIONS[targetResolution],
        frameRate: 30,
      });
      await room.localParticipant.setMicrophoneEnabled(true);
      const videoTrack = publication?.track;
      roomRef.current = room;
      videoTrackRef.current = videoTrack || null;
      setPublishing(true);
      setError("");
    } catch (connectionError) {
      await room.disconnect();
      throw connectionError;
    }
  };

  const startLive = async (event) => {
    event.preventDefault();
    if (!title.trim()) {
      setError("Saisissez un titre pour le direct.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const data = await request("/start", "POST", {
        title: title.trim(),
        resolution,
      });
      try {
        await connectPublisher(data.serverUrl, data.token, data.resolution);
      } catch (connectionError) {
        await request("/stop", "POST", {});
        throw connectionError;
      }
      setTitle("");
      await refreshStatus();
    } catch (requestError) {
      console.error("Admin live start failed:", requestError);
      setError(requestError.message || "Impossible de démarrer le direct.");
    } finally {
      setBusy(false);
    }
  };

  const resumeLive = async () => {
    setBusy(true);
    setError("");
    try {
      const data = await request("/token", "POST", {});
      await connectPublisher(
        data.serverUrl,
        data.token,
        status?.privateLive?.resolution || "720p",
      );
    } catch (requestError) {
      console.error("Admin live reconnect failed:", requestError);
      setError(requestError.message || "Impossible de reprendre la diffusion.");
    } finally {
      setBusy(false);
    }
  };

  const stopLive = async () => {
    setBusy(true);
    setError("");
    try {
      await roomRef.current?.disconnect();
      roomRef.current = null;
      videoTrackRef.current = null;
      setPublishing(false);
      if (previewRef.current) previewRef.current.srcObject = null;
      await request("/stop", "POST", {});
      await refreshStatus();
    } catch (requestError) {
      console.error("Admin live stop failed:", requestError);
      setError(requestError.message || "Impossible d’arrêter le direct.");
    } finally {
      setBusy(false);
    }
  };

  const setYouTubeVisibility = async (visible) => {
    setBusy(true);
    setError("");
    try {
      await request("/youtube-visibility", "PATCH", { visible });
      await refreshStatus();
    } catch (requestError) {
      console.error("Admin YouTube visibility update failed:", requestError);
      setError(requestError.message || "Impossible de modifier la visibilité YouTube.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="admin-content admin-live-studio">
      <div className="admin-list-heading">
        <div>
          <h2>Gestion des directs</h2>
          <p>Gérez YouTube et diffusez un direct privé aux comptes membres connectés, y compris en attente.</p>
        </div>
        <button
          type="button"
          className="admin-refresh"
          onClick={refreshStatus}
          aria-label="Actualiser le statut des directs"
        >
          <RefreshCw size={15} aria-hidden="true" />
          Actualiser
        </button>
      </div>

      {error && <p className="admin-error" role="alert">{error}</p>}

      <article className="admin-live-card">
        <div className="admin-live-card-heading">
          <div>
            <h3><Radio size={18} aria-hidden="true" /> Direct YouTube</h3>
            <p>
              {youtube?.actif
                ? `En cours${youtube.viewerCount == null ? "" : ` · ${youtube.viewerCount} spectateur(s)`}`
                : "Aucun direct YouTube détecté"}
            </p>
          </div>
          <span className={`admin-live-status${youtube?.actif ? " is-live" : ""}`}>
            {youtube?.actif ? "EN DIRECT" : "INACTIF"}
          </span>
        </div>
        <button
          type="button"
          className="admin-secondary-button"
          onClick={() => setYouTubeVisibility(!youtube?.visible)}
          disabled={busy || !youtube}
        >
          {youtube?.visible
            ? <><EyeOff size={16} aria-hidden="true" /> Masquer dans l’application</>
            : <><Eye size={16} aria-hidden="true" /> Afficher dans l’application</>}
        </button>
        <small>Ce réglage masque ou affiche YouTube dans l’application; il n’arrête pas la diffusion YouTube.</small>
      </article>

      <article className="admin-live-card">
        <div className="admin-live-card-heading">
          <div>
            <h3><Video size={18} aria-hidden="true" /> Direct privé EGC</h3>
            <p>
              {privateLive?.actif
                ? `${privateLive.title} · ${privateLive.resolution}`
                : "Accessible aux comptes membres connectés"}
            </p>
          </div>
          <span className={`admin-live-status${privateLive?.actif ? " is-live" : ""}`}>
            {privateLive?.actif ? "EN DIRECT" : "INACTIF"}
          </span>
        </div>

        {privateLive?.actif ? (
          <>
            <div className="admin-live-preview">
              {publishing
                ? <video ref={previewRef} autoPlay muted playsInline />
                : <p>La diffusion est active, mais aucune caméra d’administrateur n’est connectée.</p>}
            </div>
            <div className="admin-live-actions">
              {!publishing && (
                <button
                  type="button"
                  className="admin-secondary-button"
                  onClick={resumeLive}
                  disabled={busy}
                >
                  <Camera size={16} aria-hidden="true" /> Reprendre avec la caméra
                </button>
              )}
              <button
                type="button"
                className="admin-reject-button"
                onClick={stopLive}
                disabled={busy}
              >
                <CircleStop size={16} aria-hidden="true" /> Arrêter le direct privé
              </button>
              <span>
                {privateLive.viewerCount == null
                  ? "Spectateurs : indisponible"
                  : `${privateLive.viewerCount} spectateur(s) connecté(s)`}
              </span>
            </div>
            <section
              className="admin-live-comment-feed"
              aria-label="Commentaires du direct privé"
              aria-live="polite"
            >
              <div className="admin-live-comment-feed-heading">
                <h4><MessageCircle size={17} aria-hidden="true" /> Commentaires en direct</h4>
                <span>{liveComments.length}</span>
              </div>
              {!publishing ? (
                <p className="admin-live-comment-empty">
                  Reprenez la connexion au direct pour recevoir les commentaires.
                </p>
              ) : liveComments.length === 0 ? (
                <p className="admin-live-comment-empty">
                  En attente des commentaires des membres…
                </p>
              ) : (
                <ol className="admin-live-comment-list">
                  {liveComments.map((comment) => (
                    <li key={comment.id}>
                      <div>
                        <strong>{comment.sender}</strong>
                        <time dateTime={comment.receivedAt}>
                          {new Date(comment.receivedAt).toLocaleTimeString("fr-FR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </time>
                      </div>
                      <p>{comment.text}</p>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </>
        ) : (
          <form className="admin-live-form" onSubmit={startLive}>
            <label>
              Titre du direct
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={120}
                required
              />
            </label>
            <label>
              Caméra
              <select value={cameraId} onChange={(event) => setCameraId(event.target.value)}>
                {cameras.length === 0 && <option value="">Caméra par défaut</option>}
                {cameras.map((camera, index) => (
                  <option key={camera.deviceId} value={camera.deviceId}>
                    {camera.label || `Caméra ${index + 1}`}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Qualité vidéo
              <select value={resolution} onChange={(event) => setResolution(event.target.value)}>
                {Object.keys(LIVE_RESOLUTIONS).map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              className="admin-approve-button"
              disabled={busy || !status?.liveKitConfigured}
            >
              <Camera size={16} aria-hidden="true" />
              {busy ? "Démarrage…" : "Démarrer depuis cette caméra"}
            </button>
            {status && !status.liveKitConfigured && (
              <small>Le service LiveKit doit être configuré sur l’API avant de démarrer.</small>
            )}
          </form>
        )}
      </article>

      <article className="admin-live-card">
        <div className="admin-live-card-heading">
          <div>
            <h3><Eye size={18} aria-hidden="true" /> Accès au direct privé</h3>
            <p>{authorizedMembers.length} compte(s) membre(s) autorisé(s), en attente ou confirmé(s)</p>
          </div>
        </div>
        {authorizedMembers.length === 0 ? (
          <p className="admin-empty">Aucun compte membre autorisé pour le moment.</p>
        ) : (
          <ul className="admin-live-members">
            {authorizedMembers.map((member, index) => (
              <li key={`${member.firstName}-${member.lastName}-${index}`}>
                <span>
                  {member.firstName} {member.lastName}
                  {member.status === "pending" ? " · En attente" : " · Confirmé"}
                </span>
                <span className={member.connected ? "is-connected" : ""}>
                  {member.connected ? "Connecté" : "Autorisé"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </article>
    </section>
  );
}
