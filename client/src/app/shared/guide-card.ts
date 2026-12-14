import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LibraryGuide } from '../core/models';
import { mediaUrl } from '../core/config';

const PALETTE: [string, string][] = [
  ['#1f2937', '#0b0b0b'], ['#c2410c', '#431407'], ['#1d4ed8', '#0c1a4b'], ['#047857', '#022c22'],
  ['#9d174d', '#3b0a1f'], ['#6d28d9', '#1e0b46'], ['#a16207', '#2d1c02'], ['#0e7490', '#06242b'],
];

/** A 9:16 guide cover for the library grid. */
@Component({
  selector: 'app-guide-card',
  imports: [RouterLink],
  template: `
    @let g = guide();
    <a [routerLink]="['/guides', g.slug]" class="reel" [style.background]="background()">
      <span class="badges">
        @if (g.access === 'free') { <span class="tag">Free</span> }
        @else if (g.locked) { <span class="tag lock" aria-label="Members only">🔒 Members</span> }
        @if (g.saved) { <span class="tag">Saved</span> }
      </span>
      <span class="big">{{ g.title }}</span>
      <span class="cap">{{ g.summary || (g.tools.length ? 'Made with ' + g.tools.join(', ') : '') }}</span>
    </a>
  `,
  styles: `
    .reel{position:relative;aspect-ratio:9/16;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:16px;color:#fff;transition:transform .2s;background-size:cover;background-position:center}
    .reel:hover{transform:translateY(-3px)}
    .badges{display:flex;gap:6px;flex-wrap:wrap}
    .tag{background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:3px 10px;font-size:11px;font-weight:600;letter-spacing:.02em}
    .big{font-size:clamp(18px,3.2vw,26px);font-weight:900;line-height:1.05;letter-spacing:-.04em;text-transform:uppercase;text-shadow:0 2px 12px rgba(0,0,0,.4)}
    .cap{font-size:13px;font-weight:500;line-height:1.35;opacity:.92;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;text-shadow:0 1px 8px rgba(0,0,0,.5)}
  `,
})
export class GuideCard {
  readonly guide = input.required<LibraryGuide>();

  protected background = computed(() => {
    const g = this.guide();
    const shade = 'linear-gradient(180deg,rgba(0,0,0,.35),rgba(0,0,0,0) 35%,rgba(0,0,0,0) 55%,rgba(0,0,0,.7))';
    if (g.posterUrl) return `${shade}, url("${mediaUrl(g.posterUrl).replace(/"/g, '%22')}") center/cover`;
    let hash = 0;
    for (const ch of g.slug) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    const [a, b] = PALETTE[hash % PALETTE.length];
    return `linear-gradient(160deg,${a},${b})`;
  });
}
