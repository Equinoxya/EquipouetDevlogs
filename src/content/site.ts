// Edit this file to introduce yourself and list your projects.
export const site = {
  name: "Equipouet",
  // Browser tab title on the home page (other pages show "Page · name").
  tabTitle: "Equipouet · Baldur's Gate 3 Devlog",
  tagline: "Modding Baldur's Gate 3, one romance at a time.",
  bio: "Developer and big Baldur's Gate 3 fan. I'm building a romance mod for Enver Gortash, and this devlog is where I share how it's going: the writing, the scripting, the bugs and the small wins.",
  // Shown on the privacy policy and legal notice pages.
  contact: "equipouet.dev@gmail.com",
  // Images (URL or file in /public). Leave undefined to use the default banner and initial.
  avatar: "/avatar.jpg" as string | undefined,
  banner: "/banner.jpg" as string | undefined,
  links: [
    { label: "Bluesky", href: "https://bsky.app/profile/equipouet.bsky.social" },
    { label: "TikTok", href: "https://www.tiktok.com/@equipouet" },
    { label: "Instagram", href: "https://www.instagram.com/equipouet/" },
  ],
  projects: [
    {
      title: "Gortash Romance",
      status: "In progress",
      description: "A Baldur's Gate 3 mod that makes Enver Gortash a full romance option.",
      href: "/mods/gortash-romance" as string | undefined,
    },
  ],
};
