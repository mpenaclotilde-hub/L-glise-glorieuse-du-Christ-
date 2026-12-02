const sections = [
  {
    title: "Utilisation de l’application",
    content:
      "L’application EGC permet de consulter la Bible, les annonces et les ressources proposées par l’Église Glorieuse du Christ. Utilisez-la dans le respect des autres et de la communauté.",
  },
  {
    title: "Compte membre",
    content:
      "Les rubriques réservées aux membres sont accessibles après inscription et validation par l’administration. Gardez vos identifiants confidentiels et signalez à l’équipe toute utilisation inhabituelle de votre compte.",
  },
  {
    title: "Contenus et disponibilité",
    content:
      "Les contenus sont fournis à titre informatif et spirituel. Certaines fonctions nécessitent une connexion Internet ; les ressources déjà téléchargées peuvent rester disponibles hors ligne. L’Église peut actualiser ou interrompre une fonction pour maintenance.",
  },
  {
    title: "Respect et contenus transmis",
    content:
      "Les demandes, témoignages et renseignements envoyés doivent être exacts et respectueux. N’envoyez pas les informations personnelles d’une autre personne sans son accord.",
  },
  {
    title: "Données personnelles",
    content:
      "Les informations transmises dans les formulaires servent à répondre à votre demande et à gérer votre accès. Elles sont consultées par les personnes autorisées de l’administration et ne doivent pas être utilisées à d’autres fins.",
  },
  {
    title: "Acceptation",
    content:
      "Ces conditions sont consultables à tout moment. Leur acceptation n’est pas obligatoire pour créer un compte.",
  },
];

export default function TermsOfUse() {
  return (
    <main className="terms-of-use-page">
      <header className="terms-of-use-header">
        <span>INFORMATIONS</span>
        <h1>Conditions générales d’utilisation</h1>
        <p>
          Version consultable — aucune case d’acceptation n’est requise à
          l’inscription.
        </p>
      </header>
      {sections.map(({ title, content }) => (
        <section className="terms-of-use-section" key={title}>
          <h2>{title}</h2>
          <p>{content}</p>
        </section>
      ))}
    </main>
  );
}
