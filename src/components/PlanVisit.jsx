import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Accessibility,
  ArrowUpRight,
  Baby,
  CarFront,
  Check,
  Clock3,
  MapPin,
  MessageCircle,
  Music2,
  ParkingCircle,
  UsersRound,
} from "lucide-react";
import { API_URL } from "../services/apiConfig.js";
import welcomePhoto from "../assets/visit-welcome.png";
import worshipPhoto from "../assets/visit-worship.png";
import stagePhoto from "../assets/visit-stage.png";
import worshipTeamPhoto from "../assets/visit-worship-team.png";
import communityPhoto from "../assets/visit-community.png";
import "./PlanVisit.css";

const CHURCH_SEARCH = "Église Glorieuse du Christ Dix Maisons face station Brazzaville";
const MAP_EMBED_URL = `https://maps.google.com/maps?q=${encodeURIComponent(CHURCH_SEARCH)}&output=embed`;
const MAP_DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(CHURCH_SEARCH)}`;
const WHATSAPP_URL = "https://wa.me/242067527474";

const visitPhotos = [
  { src: welcomePhoto, alt: "Panneau de bienvenue de l’Église Glorieuse du Christ" },
  { src: worshipPhoto, alt: "Un moment de culte à l’Église Glorieuse du Christ" },
  { src: stagePhoto, alt: "La scène pendant une célébration EGC" },
  { src: worshipTeamPhoto, alt: "L’équipe de louange pendant le culte" },
  { src: communityPhoto, alt: "Les membres réunis pendant une célébration" },
];

const faqs = [
  ["Dois-je m’habiller d’une certaine façon ?", "Non. Viens comme tu es, dans une tenue où tu te sens à l’aise."],
  ["Combien de temps dure le culte ?", "Environ 1 heure à 1 heure 15."],
  ["Y a-t-il un programme séparé pour les enfants ?", "Les enfants sont les bienvenus. Contacte l’accueil avant ta venue pour connaître l’organisation du jour."],
  ["Puis-je venir sans être chrétien ?", "Bien sûr. Tu peux découvrir l’église, écouter et poser tes questions librement."],
  ["Que faire si j’arrive en retard ?", "Entre discrètement et installe-toi. L’équipe d’accueil pourra t’orienter."],
  ["Y a-t-il un temps de collecte ?", "Une offrande peut être proposée pendant le culte, mais elle reste entièrement libre."],
];

function getTodayDate() {
  const date = new Date();
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
}

export default function PlanVisit({ dark }) {
  const [form, setForm] = useState({
    firstName: "",
    contact: "",
    visitDate: "",
    adults: 1,
    children: 0,
    firstVisit: true,
    needs: "",
    consent: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const updateForm = (event) => {
    const { name, value, checked, type } = event.target;
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const submitVisit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setStatus("");
    try {
      const response = await fetch(`${API_URL}/api/visits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          adults: Number(form.adults),
          children: Number(form.children),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "L’envoi de votre demande a échoué.");
      setForm({
        firstName: "",
        contact: "",
        visitDate: "",
        adults: 1,
        children: 0,
        firstVisit: true,
        needs: "",
        consent: false,
      });
      setStatus("Merci ! Quelqu’un de l’équipe vous contactera pour préparer votre accueil.");
    } catch (requestError) {
      console.error("Impossible d’enregistrer la visite prévue :", requestError);
      setError(requestError.message || "Impossible d’envoyer votre demande. Réessayez ou contactez-nous sur WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className={`plan-visit-page${dark ? " is-dark" : ""}`}>
      <section className="plan-visit-hero">
        <div className="plan-visit-hero-copy">
          <span className="plan-visit-eyebrow">BIENVENUE À L’EGC</span>
          <h1>Planifie ta visite,<br /><em>on t’attend.</em></h1>
          <p>
            Que tu viennes pour la première fois ou que tu reviennes, tu es le bienvenu.
            Viens comme tu es : seul, en famille, avec tes questions ou simplement pour découvrir.
          </p>
          <a className="plan-visit-primary-link" href="#plan-visit-form">
            Prévenir l’équipe de mon arrivée <ArrowUpRight size={17} aria-hidden="true" />
          </a>
          <div className="plan-visit-hero-meta">
            <span><Clock3 size={16} aria-hidden="true" /> Dimanche à 9 h</span>
            <span><MapPin size={16} aria-hidden="true" /> Brazzaville · Dix Maisons</span>
          </div>
        </div>
        <div className="plan-visit-hero-image">
          <img src={welcomePhoto} alt="Le panneau de bienvenue à l’Église Glorieuse du Christ" />
          <span>Tu es attendu, tout simplement.</span>
        </div>
      </section>

      <section className="plan-visit-content">
        <header className="plan-visit-section-heading">
          <span className="plan-visit-eyebrow">TA PREMIÈRE VISITE</span>
          <h2>Voici comment ça se passe</h2>
          <p>Quelques repères pour arriver sereinement et profiter du moment.</p>
        </header>

        <div className="plan-visit-info-grid">
          <article className="plan-visit-info-card">
            <span className="plan-visit-icon"><Clock3 size={20} aria-hidden="true" /></span>
            <h3>Le culte</h3>
            <p><strong>Chaque dimanche à 9 h</strong></p>
            <p>Prévois environ 1 h à 1 h 15 : louange, prédication, prière et annonces.</p>
          </article>
          <article className="plan-visit-info-card">
            <span className="plan-visit-icon"><MapPin size={20} aria-hidden="true" /></span>
            <h3>Nous trouver</h3>
            <p><strong>Dix Maisons, en face de la station</strong></p>
            <p>Brazzaville, République du Congo. Repère l’enseigne EGC et l’accueil à l’entrée.</p>
            <a href={MAP_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer">
              Itinéraire sur Google Maps <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </article>
          <article className="plan-visit-info-card">
            <span className="plan-visit-icon"><ParkingCircle size={20} aria-hidden="true" /></span>
            <h3>Se garer</h3>
            <p>Trois grandes places sont disponibles devant l’église, à gauche et à droite.</p>
            <p>Les informations sur les transports en commun sont à confirmer.</p>
          </article>
          <article className="plan-visit-info-card">
            <span className="plan-visit-icon"><Accessibility size={20} aria-hidden="true" /></span>
            <h3>Accessibilité</h3>
            <p>Tu nous as indiqué qu’il n’y a pas d’ascenseur ni de marche à l’entrée pour le moment.</p>
            <p>Pour un besoin particulier, écris-nous avant de venir afin que l’équipe prépare ton accueil.</p>
          </article>
          <article className="plan-visit-info-card">
            <span className="plan-visit-icon"><Baby size={20} aria-hidden="true" /></span>
            <h3>Enfants & familles</h3>
            <p>Les enfants sont les bienvenus au culte. L’organisation d’un programme séparé et les équipements bébé sont à confirmer.</p>
          </article>
          <article className="plan-visit-info-card">
            <span className="plan-visit-icon"><Music2 size={20} aria-hidden="true" /></span>
            <h3>Viens comme tu es</h3>
            <p>Pas de tenue particulière et rien à apporter. Une Bible est la bienvenue, mais ce n’est pas obligatoire.</p>
          </article>
        </div>

        <section className="plan-visit-map-section" aria-labelledby="plan-visit-map-title">
          <div className="plan-visit-map-copy">
            <span className="plan-visit-eyebrow">BRAZZAVILLE · DIX MAISONS</span>
            <h2 id="plan-visit-map-title">On se retrouve ici</h2>
            <p>En face de la station, à Dix Maisons. Si tu as besoin d’aide pour trouver l’entrée, appelle-nous.</p>
            <a href="tel:+242067527474">+242 06 752 74 74</a>
            <p className="plan-visit-other-locations">
              Tu souhaites visiter une autre assemblée ?
              {" "}<Link to="/localisation">Voir Pointe-Noire et Oyo</Link>
            </p>
            <a className="plan-visit-map-link" href={MAP_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer">
              <CarFront size={17} aria-hidden="true" /> Ouvrir l’itinéraire
            </a>
          </div>
          <iframe
            className="plan-visit-map"
            title="Carte pour trouver l’Église Glorieuse du Christ à Dix Maisons, Brazzaville"
            src={MAP_EMBED_URL}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </section>

        <section className="plan-visit-gallery" aria-labelledby="plan-visit-gallery-title">
          <div className="plan-visit-section-heading">
            <span className="plan-visit-eyebrow">UN APERÇU DE CHEZ NOUS</span>
            <h2 id="plan-visit-gallery-title">Quelques images de nos rencontres</h2>
          </div>
          <div className="plan-visit-photo-grid">
            {visitPhotos.map((photo) => (
              <img key={photo.src} src={photo.src} alt={photo.alt} loading="lazy" />
            ))}
          </div>
        </section>

        <section className="plan-visit-faq" aria-labelledby="plan-visit-faq-title">
          <div className="plan-visit-section-heading">
            <span className="plan-visit-eyebrow">QUESTIONS FRÉQUENTES</span>
            <h2 id="plan-visit-faq-title">Tu peux venir l’esprit tranquille</h2>
          </div>
          <div className="plan-visit-faq-list">
            {faqs.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="plan-visit-form-section" id="plan-visit-form">
          <div className="plan-visit-form-intro">
            <span className="plan-visit-eyebrow">ON PRÉPARE TON ACCUEIL</span>
            <h2>Tu prévois de venir ?</h2>
            <p>Quelques informations suffisent. Notre équipe pourra te reconnaître et t’accueillir.</p>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={17} aria-hidden="true" /> Une question ? Écris-nous sur WhatsApp
            </a>
            <small>Nous répondons sous 48 h.</small>
          </div>
          <form className="plan-visit-form" onSubmit={submitVisit}>
            <label>
              Ton prénom
              <input name="firstName" required maxLength={80} autoComplete="given-name" value={form.firstName} onChange={updateForm} />
            </label>
            <label>
              E-mail ou téléphone
              <input name="contact" required maxLength={254} autoComplete="email" placeholder="Pour te confirmer l’accueil" value={form.contact} onChange={updateForm} />
            </label>
            <label>
              Date prévue
              <input name="visitDate" type="date" min={getTodayDate()} required value={form.visitDate} onChange={updateForm} />
            </label>
            <div className="plan-visit-form-row">
              <label>
                Adultes
                <input name="adults" type="number" min="1" max="12" required value={form.adults} onChange={updateForm} />
              </label>
              <label>
                Enfants
                <input name="children" type="number" min="0" max="12" required value={form.children} onChange={updateForm} />
              </label>
            </div>
            <label className="plan-visit-consent">
              <input name="firstVisit" type="checkbox" checked={form.firstVisit} onChange={updateForm} />
              <span>C’est ma première visite à l’EGC.</span>
            </label>
            <label>
              Besoin particulier <span>(facultatif)</span>
              <textarea name="needs" maxLength={300} rows={3} placeholder="Accessibilité, accueil d’un enfant, autre…" value={form.needs} onChange={updateForm} />
            </label>
            <label className="plan-visit-consent">
              <input name="consent" type="checkbox" required checked={form.consent} onChange={updateForm} />
              <span>J’accepte que l’équipe utilise ces informations pour préparer ma visite et me contacter à ce sujet.</span>
            </label>
            <button type="submit" disabled={submitting}>
              {submitting ? "Envoi en cours…" : "Je prévois ma visite"} <UsersRound size={17} aria-hidden="true" />
            </button>
            {status && <p className="plan-visit-success" role="status"><Check size={18} aria-hidden="true" />{status}</p>}
            {error && <p className="plan-visit-error" role="alert">{error}</p>}
            <small className="plan-visit-privacy">Tes coordonnées restent réservées à l’équipe d’accueil pour cette visite.</small>
          </form>
        </section>
      </section>
    </main>
  );
}
