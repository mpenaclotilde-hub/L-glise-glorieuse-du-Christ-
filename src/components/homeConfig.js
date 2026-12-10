import bibleReadingImage from "../assets/bible-reading.jpg";
import eventsGatheringImage from "../assets/events-gathering.jpg";
import liveBroadcastImage from "../assets/live-broadcast.jpg";
import formationsSessionImage from "../assets/formations-session.jpg";
import prayerImage from "../assets/prayer.jpg";
import churchBuildingImage from "../assets/church-building.jpg";
import egcFamilyImage from "../assets/egc-family.jpg";
import testimonyImage from "../assets/testimony.jpg";
import invitationImage from "../assets/invitation.jpg";
import aboutTeamImage from "../assets/about-team.jpg";
import visitorsImage from "../assets/visitors.jpg";
import donationImage from "../assets/donation.jpg";

export const FEATURES = [
  {
    id: "events",
    label: "Événements",
    description: "Calendrier et rencontres",
    icon: "calendar",
    path: "/events",
  },
  {
    id: "media",
    label: "Direct",
    description: "Suivre le culte en ligne",
    icon: "media",
    path: "/live",
  },
  {
    id: "bible_online",
    label: "Bible",
    description: "Lire et méditer la Parole",
    icon: "bible",
    path: "/bible",
  },
  {
    id: "about",
    label: "À Propos",
    description: "Notre vision et histoire",
    icon: "about",
    path: "/about",
  },
  {
    id: "invitation",
    label: "Invitation",
    description: "Inviter un proche",
    icon: "members",
    path: "/invitation",
  },
  {
    id: "find_church",
    label: "Trouver mon église",
    description: "Horaires et adresses",
    icon: "location",
    path: "/localisation",
  },
  {
    id: "prayer",
    label: "Demande de prière",
    description: "Confiez votre besoin",
    icon: "prayer",
    path: "/prayer",
  },
  {
    id: "impact_groups",
    label: "Famille EGC",
    description: "Trouvez une communauté",
    icon: "members",
    path: "/impact-groups",
  },
  {
    id: "testimony",
    label: "Partager un témoignage",
    description: "Partager votre histoire",
    icon: "bible_book",
    path: "/testimony",
  },
  {
    id: "formations",
    label: "Nos formations",
    description: "Grandir dans la foi",
    icon: "members",
    path: "/formations",
  },
];

export const NATIVE_HOME_ACTIONS = [
  { id: "bible", label: "Bible", icon: "bible_book", path: "/bible", image: bibleReadingImage },
  { id: "events", label: "Événements", icon: "calendar", path: "/events", image: eventsGatheringImage },
  { id: "live", label: "Direct", icon: "media", path: "/live", image: liveBroadcastImage },
  { id: "formations", label: "Formations", icon: "growth", path: "/formations", image: formationsSessionImage },
  { id: "prayer", label: "Prière", icon: "prayer", path: "/prayer", image: prayerImage },
  { id: "locations", label: "Nos églises", icon: "location", path: "/localisation", image: churchBuildingImage },
  { id: "impact-groups", label: "Famille EGC", icon: "members", path: "/impact-groups", image: egcFamilyImage },
  { id: "testimonies", label: "Partager un témoignage", icon: "news", path: "/testimony", image: testimonyImage },
  { id: "invitation", label: "Inviter", icon: "members", path: "/invitation", image: invitationImage },
  { id: "about", label: "À propos", icon: "about", path: "/about", image: aboutTeamImage },
  { id: "visitors", label: "Visiteurs", icon: "user", path: "/visiteurs", image: visitorsImage },
  { id: "give", label: "Dons", icon: "offerings", path: "/give", image: donationImage },
];

export const NATIVE_HOME_GROUPS = [
  {
    id: "bible",
    label: "Bible",
    icon: "bible_book",
    actionIds: [
      "bible",
      "read-bible",
      "reading-plan",
      "personal-reading-plan",
      "history",
      "reminders",
      "encouragement",
    ],
  },
  {
    id: "church",
    label: "Vie de l’Église",
    icon: "calendar",
    actionIds: ["events", "live", "locations", "about"],
  },
  {
    id: "community",
    label: "Communauté",
    icon: "members",
    actionIds: ["impact-groups", "testimonies", "invitation", "visitors"],
  },
  {
    id: "growth",
    label: "Grandir",
    icon: "growth",
    actionIds: ["formations", "encouragement"],
  },
  {
    id: "engagement",
    label: "S’engager",
    icon: "prayer",
    actionIds: ["prayer", "give"],
  },
];

export const RAILWAY_ADMIN_FEATURE = {
  id: "admin",
  label: "Administration",
  icon: "user",
  path: "/admin",
};

export const FUTURE_FEATURES = [
  { id: "offerings", label: "Offrandes et dîmes", icon: "offerings", path: "/give" },
  { id: "growth", label: "Bibliothèques", icon: "bible_book", path: "/testimony" },
  { id: "search", label: "Recherche", icon: "bible", path: "/search" },
  { id: "visitors", label: "Accueil des visiteurs", icon: "members", path: "/visiteurs" },
];

export const NAV_ITEMS = [
  { id: "home", label: "Accueil", icon: "home" },
  { id: "bible", label: "Bible", icon: "bible" },
  { id: "give", label: "Dons", icon: "give2" },
  { id: "profile", label: "Mon Profil", icon: "profile" },
];
