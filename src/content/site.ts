// Edit this file to introduce yourself and list your projects.
export const site = {
  name: "Equipouet",
  tagline: "I make games and talk about how, right here.",
  bio: "Write a few lines about yourself here: who you are, what you make, why this devlog.",
  // Images (URL or file in /public). Leave undefined to use the default banner and initial.
  avatar: "/avatar.jpg" as string | undefined,
  banner: undefined as string | undefined,
  links: [
    { label: "Bluesky", href: "https://bsky.app/" },
    { label: "TikTok", href: "https://www.tiktok.com/" },
    { label: "Instagram", href: "https://www.instagram.com/" },
  ],
  projects: [
    {
      title: "Main project",
      status: "In development",
      description: "One catchy sentence. Replace me.",
      href: "/devlog" as string | undefined,
    },
    {
      title: "Other project",
      status: "Prototype",
      description: "One catchy sentence. Replace me.",
      href: undefined as string | undefined,
    },
  ],
};
