'use client';

import { useEffect, useState } from 'react';

// The live blog. Phage is a Jekyll project site (baseurl "/phage") that deploys
// under the same custom domain, so a root-relative path reaches it in production.
export const PHAGE_URL = '/phage/';

interface Excerpt {
  text: string;
  source: string;
}

// Same `{ … }` block format as public/quotes.txt: the last line of each block is
// the source (essay title), everything above it is the excerpt body. A leading
// "- " on the source line is optional.
function parseExcerpts(raw: string): Excerpt[] {
  const matches = [...raw.matchAll(/\{([\s\S]*?)\}/g)];
  return matches
    .map((m) => {
      const lines = m[1].replace(/^\n+|\n+$/g, '').split('\n');
      if (lines.length > 1) {
        const source = lines.pop()!.trim().replace(/^-\s*/, '');
        return { text: lines.join(' ').trim(), source };
      }
      return { text: lines[0]?.trim() ?? '', source: '' };
    })
    .filter((e) => e.text);
}

export default function PhageSection() {
  const [excerpt, setExcerpt] = useState<Excerpt | null>(null);

  // Fetched + chosen on the client (like the quote divider) so static export
  // doesn't bake one excerpt in and it re-rolls per visit.
  useEffect(() => {
    fetch('/quotesPhage.txt')
      .then((r) => r.text())
      .then((raw) => {
        const excerpts = parseExcerpts(raw);
        if (excerpts.length) {
          setExcerpt(excerpts[Math.floor(Math.random() * excerpts.length)]);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <section className="phage-section" aria-label="Phage — my blog">
      {/* Yui earnestly holding her sign. Absolute within the left grid track so
          she never shifts the logo off the viewport's true center. Clickable. */}
      <a
        className="phage-yui"
        href={PHAGE_URL}
        aria-label="Yui says: i have a blog — read Phage"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/phage-art/yui.png" alt="" aria-hidden="true" />
      </a>

      {/* Center column: the logo stack. Perfectly centered in the viewport. */}
      <div className="phage-center">
        <a className="phage-logo-link" href={PHAGE_URL} aria-label="Phage — my blog">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="phage-logo" src="/phage-art/phage-logo-white.png" alt="PHAGE" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="phage-subtitle"
            src="/phage-art/phage-subtitle-white.png"
            alt="in all my fragmented theory"
          />
        </a>

        {excerpt && (
          <p className="phage-excerpt">
            {excerpt.text}
            {excerpt.source && (
              <span className="phage-excerpt-source">— {excerpt.source}</span>
            )}
          </p>
        )}
      </div>

      {/* Right column: a falling Icarus mirrors Yui on the left so the logo
          stays flanked and the section reads balanced. Purely decorative, and —
          like Yui — it lives in a fixed-fraction track so it never nudges the
          logo off centre. */}
      <div className="phage-icarus" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icarus.png" alt="" />
      </div>

      {/* Full-width row of its own, so this big link doesn't widen the centre
          column (which would squeeze Yui/Icarus). */}
      <a className="phage-read" href={PHAGE_URL}>
        click to read
      </a>
    </section>
  );
}
