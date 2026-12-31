// ─────────────────────────────────────────────────────────────────────────────
// Project collections, surfaced by the two landscape buttons on the home page.
//
//   personal  → the Miami-sunset button  (RIGHT) — razzyshmazzy's own repos,
//               loaded from public/repos.json.
//   hackathon → the golden-desert button (LEFT)  — built with the Marin Catholic
//               CS club; fetched live from the GitHub org below.
//
// To re-scope either collection, edit the exclude sets (or the org name). The
// hackathon list comes straight from GitHub, so new club projects appear
// automatically; personal projects come from the synced repos.json.
// ─────────────────────────────────────────────────────────────────────────────

export type ProjectCategory = 'hackathon' | 'personal';

// GitHub organisation the hackathon projects live under.
export const HACKATHON_ORG = 'MarinCatholicCS';

// Exactly these org repos appear as hackathon projects, shown in this order.
// (aquaagent isn't in the org yet — it'll surface automatically once it's
// pushed there. Add/remove names here to curate the collection.)
export const HACKATHON_INCLUDE = ['aquaagent', 'scall', 'voluntir', 'terraview', 'flipus'];

// Personal repos to hide. phage has its own section; the rest were pruned by
// request, leaving doccer / library / atlens / cipher / basher.
export const PERSONAL_EXCLUDE = new Set<string>([
  'phage',
  'razzyshmazzy',
  'razzyshmazzy.github.io',
  'chess',
  'money',
  'website',
  'status32',
  'esp32',
  'ratemyteacher',
]);
