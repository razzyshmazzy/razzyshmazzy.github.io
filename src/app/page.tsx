'use client';

import { useEffect, useRef, useState } from 'react';
import Hero from '@/components/Hero';
import NecoWalker from '@/components/NecoWalker';
import QuoteDivider from '@/components/QuoteDivider';
import PhageSection from '@/components/PhageSection';
import ProjectNav from '@/components/ProjectNav';
import RepoGrid from '@/components/RepoGrid';
import AboutMe from '@/components/AboutMe';
import {
  HACKATHON_ORG,
  HACKATHON_INCLUDE,
  PERSONAL_EXCLUDE,
  type ProjectCategory,
} from '@/config/projectCategories';
import type { Repo, ReposData } from '@/types/repo';

type LoadState = 'idle' | 'loading' | 'loaded' | 'error';

const byUpdatedDesc = (a: Repo, b: Repo) =>
  new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();

// Map a raw GitHub REST repo object onto our Repo shape.
function fromGitHub(r: Record<string, unknown>): Repo {
  return {
    name: String(r.name),
    description: (r.description as string) ?? null,
    image: null,
    language: (r.language as string) ?? null,
    stars: (r.stargazers_count as number) ?? 0,
    url: String(r.html_url),
    homepage: (r.homepage as string) || null,
    updatedAt: String(r.updated_at),
    topics: (r.topics as string[]) ?? [],
    summary: null,
  };
}

export default function HomePage() {
  // Personal projects — razzyshmazzy's own repos (public/repos.json).
  const [personal, setPersonal] = useState<Repo[]>([]);
  const [personalState, setPersonalState] = useState<LoadState>('loading');

  // Hackathon projects — fetched live from the Marin Catholic CS org, lazily on
  // first open, then cached for the session.
  const [hackathon, setHackathon] = useState<Repo[]>([]);
  const [hackathonState, setHackathonState] = useState<LoadState>('idle');

  const [active, setActive] = useState<ProjectCategory | null>(null);
  // One-time guard for the lazy hackathon fetch (reset on error to allow retry),
  // plus a mount flag so a late fetch never setStates after the page unmounts.
  const hackathonStartedRef = useRef(false);
  const mountedRef = useRef(true);
  useEffect(() => () => void (mountedRef.current = false), []);

  useEffect(() => {
    fetch('/repos.json')
      .then((r) => r.json())
      .then((data: ReposData) => {
        const list = (data.repos ?? [])
          .filter((r) => !PERSONAL_EXCLUDE.has(r.name))
          .sort(byUpdatedDesc);
        setPersonal(list);
        setPersonalState('loaded');
      })
      .catch(() => setPersonalState('error'));
  }, []);

  // Lazy-load the hackathon collection the first time it's opened. Depends only
  // on `active` (not on hackathonState) so that flipping to 'loading' can't
  // re-run this effect and abort its own in-flight fetch. Everything runs
  // through a promise chain so no setState fires synchronously in the effect.
  useEffect(() => {
    if (active !== 'hackathon' || hackathonStartedRef.current) return;
    hackathonStartedRef.current = true;
    const CACHE_KEY = 'hackathonRepos';

    Promise.resolve()
      .then(() => {
        const cached = sessionStorage.getItem(CACHE_KEY);
        if (cached) {
          try {
            const parsed = JSON.parse(cached) as Repo[];
            if (mountedRef.current) {
              setHackathon(parsed);
              setHackathonState('loaded');
            }
            return null; // served from cache — skip the network
          } catch {
            /* corrupt cache — fall through to a fresh fetch */
          }
        }
        if (mountedRef.current) setHackathonState('loading');
        return fetch(
          `https://api.github.com/orgs/${HACKATHON_ORG}/repos?per_page=100&sort=updated`,
          { headers: { Accept: 'application/vnd.github+json' } }
        ).then((r) => {
          if (!r.ok) throw new Error(`GitHub ${r.status}`);
          return r.json() as Promise<Record<string, unknown>[]>;
        });
      })
      .then((list) => {
        if (!list || !mountedRef.current) return;
        // Keep only the allow-listed repos, in the order they're listed.
        const order = new Map(HACKATHON_INCLUDE.map((n, i) => [n, i]));
        const repos = list
          .map(fromGitHub)
          .filter((r) => order.has(r.name))
          .sort((a, b) => order.get(a.name)! - order.get(b.name)!);
        setHackathon(repos);
        setHackathonState('loaded');
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify(repos));
        } catch {
          /* storage full / unavailable — not fatal */
        }
      })
      .catch(() => {
        hackathonStartedRef.current = false; // let a later open retry
        if (mountedRef.current) setHackathonState('error');
      });
  }, [active]);

  // The collection reveals in place — the page just grows taller, the viewport
  // stays where it is (no scroll-into-view).

  const shown = active === 'hackathon' ? hackathon : active === 'personal' ? personal : [];
  const state =
    active === 'hackathon' ? hackathonState : active === 'personal' ? personalState : 'loaded';

  return (
    <>
      <Hero />
      <NecoWalker />
      <QuoteDivider />

      <PhageSection />

      <ProjectNav onSelect={setActive} />

      <div
        className={`project-reveal${active ? ' open' : ''}`}
        aria-hidden={!active}
      >
        <div className="project-reveal__inner">
          <div className="page">
            {state === 'loading' ? (
              <div className="grid-empty">Loading projects…</div>
            ) : state === 'error' ? (
              <div className="grid-empty">
                {active === 'hackathon'
                  ? `Couldn't reach GitHub to load the ${HACKATHON_ORG} projects — try again in a bit.`
                  : 'Could not load repos.json — make sure it exists in the public directory.'}
              </div>
            ) : (
              // Keyed on category so switching collections replays the fade-in.
              <RepoGrid key={active ?? 'none'} repos={shown} />
            )}
          </div>
        </div>
      </div>

      <AboutMe />
      {/* The hoover tower (.tower-deco / public/hoover.png) is intentionally not
          rendered — kept in the codebase/assets for possible future return. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="sunny-deco" src="/sunny.png" alt="sunny" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="torii-deco" src="/torii-gate.png" alt="torii gate" />
    </>
  );
}
