// Edit this file to update a mod's progress, or to add a new mod.
// Each entry gets a card on /mods and its own page at /mods/<slug>.

export type PieceStatus = "done" | "testing" | "writing";

export type Piece = {
  title: string;
  // Shown in place of the title until the reader clicks "Show spoilers".
  spoilerFree?: string;
  // done: works in game · testing: in the mod, to be tested · writing: still being written
  status: PieceStatus;
  // Cameras, poses and timing are in place.
  staged?: boolean;
};

export type Mod = {
  slug: string;
  title: string;
  status: string;
  description: string;
  release: string;
  // Date of the last progress update (YYYY-MM-DD).
  updated: string;
  image: string;
  imageAlt: string;
  groups: { name: string; pieces: Piece[] }[];
  animations?: { done: number; total: number };
  next: { title: string; text: string }[];
};

export const mods: Mod[] = [
  {
    slug: "gortash-romance",
    title: "Gortash Romance",
    status: "In progress",
    description: "A Baldur's Gate 3 mod that makes Enver Gortash a full romance option, for Tav and for the Dark Urge.",
    release: "No release date yet",
    updated: "2026-12-28",
    image: "/mods/gortash-romance.jpg",
    imageAlt: "Enver Gortash smiling in the sun",
    groups: [
      {
        name: "The romance",
        pieces: [
          { title: "The invitation", status: "done", staged: true },
          { title: "An evening in his office", status: "done", staged: true },
          { title: "The ball", status: "done", staged: true },
          { title: "The private night", spoilerFree: "A later scene", status: "done", staged: true },
          { title: "The endings, where he can survive", spoilerFree: "The endings", status: "done", staged: true },
        ],
      },
      {
        name: "The quests",
        pieces: [
          { title: "In the Shadow of the Patriars", spoilerFree: "First quest", status: "testing" },
          { title: "The Flymm House", spoilerFree: "Second quest", status: "testing" },
          { title: "Who Was It For?", spoilerFree: "Dark Urge quest", status: "testing", staged: true },
          { title: "Raphael's Receipt", spoilerFree: "Fourth quest", status: "testing", staged: true },
        ],
      },
      {
        name: "The extras",
        pieces: [
          { title: "Talking to him any time", status: "done", staged: true },
          { title: "The Foundry: arrest and judgement", spoilerFree: "A major confrontation", status: "testing" },
          { title: "Companion reactions", status: "testing", staged: true },
          { title: "His jealousy", status: "testing", staged: true },
          { title: "Gifts", status: "testing", staged: true },
          { title: "After Orin", spoilerFree: "A scene after a big fight", status: "testing" },
          { title: "Dark Urge memories", status: "testing" },
          { title: "The breakup letter", spoilerFree: "A last letter", status: "testing", staged: true },
          { title: "Halsin and Minsc react", status: "testing" },
          { title: "Before the Iron Throne", spoilerFree: "An extra conversation", status: "writing" },
          { title: "A Dark Urge keepsake", status: "writing" },
        ],
      },
    ],
    animations: { done: 8, total: 16 },
    next: [
      { title: "Playing the newest chapter.", text: "It's in the mod, and now it has to survive me." },
      { title: "Halsin and Minsc.", text: "They have opinions about your new boyfriend." },
      { title: "Animations.", text: "More gestures, made to fit every body type." },
      { title: "Full playthroughs.", text: "Tav and Dark Urge, in English and French." },
    ],
  },
];
