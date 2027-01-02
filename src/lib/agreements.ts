// Confidentiality agreements of the private spaces (see specs/accord-confidentialite.md).
// Increase the version when a text changes: everyone has to accept it again.

export type Space = "beta" | "translate";
// Last agreement accepted, as saved with each tester and translator.
export type Agreed = { agreement_version: number | null; agreed_at: string | null };

export const AGREEMENTS: Record<Space, { version: number; space: string; title: string; text: string }> = {
  beta: {
    version: 1,
    space: "the beta space",
    title: "Gortash Romance: beta confidentiality agreement",
    text: `Thank you for helping test the mod! Before you start, please agree to these rules.

1. **Keep the files private.** Don't share, upload or repost the mod, its files or the download link.
2. **Keep the content secret.** Don't post or stream screenshots, videos, dialogue or story details, and don't describe them to others, without Equipouet's written permission.
3. **Keep your access personal.** Don't share your sign-in links or let anyone else use your account.
4. **Respect the other testers.** Don't share their nicknames, bug reports or screenshots.
5. **Don't reuse the work.** Don't copy or modify the mod's content, or use it in another project.
6. **Report leaks.** If you share something by mistake or see a leak, tell Equipouet quickly.

**How long:** rules 1 and 2 end for everything included in the public release, once it is out. Anything not released stays private. The other rules continue, even if you leave the beta.

**If you break these rules,** your access can be removed.

**Leaving:** you can stop at any time. Please delete your copy of the beta files when you do.`,
  },
  translate: {
    version: 1,
    space: "the translator space",
    title: "Gortash Romance: translator confidentiality agreement",
    text: `Thank you for helping translate the mod! Before you start, please agree to these rules.

1. **Keep the files private.** Don't share, upload or repost the English texts or the translation files.
2. **Keep the content secret.** Don't post or stream dialogue, story details or extracts of your translation, and don't describe them to others, without Equipouet's written permission.
3. **Keep your access personal.** Don't share your sign-in links or let anyone else use your account.
4. **Respect the other translators.** Don't share their nicknames or files.
5. **Don't reuse the work.** Only use the texts to translate this mod, not in another project.
6. **Report leaks.** If you share something by mistake or see a leak, tell Equipouet quickly.

**How long:** rules 1 and 2 end for everything included in the public release, once it is out. Anything not released stays private. The other rules continue, even if you stop translating.

**If you break these rules,** your access can be removed.

**Leaving:** you can stop at any time. Please delete your copy of the files when you do.`,
  },
};
