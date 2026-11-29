// Modifie ce fichier pour te présenter et lister tes projets.
export const site = {
  name: "Equipouet",
  tagline: "Je fabrique des jeux et je raconte comment, ici.",
  bio: "Écris ici quelques lignes sur toi : qui tu es, ce que tu fais, pourquoi ce devlog.",
  links: [
    { label: "Bluesky", href: "https://bsky.app/" },
    { label: "TikTok", href: "https://www.tiktok.com/" },
    { label: "Instagram", href: "https://www.instagram.com/" },
  ],
  projects: [
    {
      title: "Projet principal",
      status: "En développement",
      description: "Une phrase qui donne envie. Remplace-moi.",
      href: "/devlog" as string | undefined,
    },
    {
      title: "Autre projet",
      status: "Prototype",
      description: "Une phrase qui donne envie. Remplace-moi.",
      href: undefined as string | undefined,
    },
  ],
};
