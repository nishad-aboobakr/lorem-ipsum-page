import { PrerenderFallback, RenderMode, ServerRoute } from '@angular/ssr';
import { API_BASE } from './core/config';

/** Every published guide's slug, so each guide gets its own prerendered page. */
async function guideSlugs(): Promise<{ slug: string }[]> {
  const out: { slug: string }[] = [];
  try {
    for (let page = 1; page <= 50; page++) {
      const res = await fetch(`${API_BASE}/api/guides?limit=60&page=${page}`);
      if (!res.ok) break;
      const body = (await res.json()) as { guides: { slug: string }[]; total: number };
      out.push(...body.guides.map((g) => ({ slug: g.slug })));
      if (!body.guides.length || out.length >= body.total) break;
    }
  } catch {
    // The API is out of reach: guide pages still work, they just load in the browser.
  }
  return out;
}

// Public pages are prerendered to HTML so search engines and AI tools can read them
// without running JavaScript. Signed-in pages stay browser-only.
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'guides', renderMode: RenderMode.Prerender },
  { path: 'guides/:slug', renderMode: RenderMode.Prerender, getPrerenderParams: guideSlugs, fallback: PrerenderFallback.Client },
  { path: 'join', renderMode: RenderMode.Prerender },
  { path: 'privacy', renderMode: RenderMode.Prerender },
  { path: 'terms', renderMode: RenderMode.Prerender },
  { path: 'refunds', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Client },
];
