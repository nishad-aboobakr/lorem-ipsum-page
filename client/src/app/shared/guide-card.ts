import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LibraryGuide } from '../core/models';
import { mediaUrl } from '../core/config';
import { Icon } from './icon';

const PALETTE: [string, string][] = [
  ['#1f2937', '#0b0b0b'], ['#c2410c', '#431407'], ['#1d4ed8', '#0c1a4b'], ['#047857', '#022c22'],
  ['#9d174d', '#3b0a1f'], ['#6d28d9', '#1e0b46'], ['#a16207', '#2d1c02'], ['#0e7490', '#06242b'],
];

/** A 9:16 guide cover for the library grid. */
@Component({
  selector: 'app-guide-card',
  imports: [RouterLink, Icon],
  template: `
    @let g = guide();
    <a [routerLink]="['/guides', g.slug]" class="reel" [style.background]="background()">
      <span class="badges">
        @if (g.access === 'free') { <span class="tag">Free</span> }
        @else if (g.locked) { <span class="tag" aria-label="Members only"><app-icon name="lock" [size]="11" />Members</span> }
        @if (g.saved) { <span class="tag"><app-icon name="bookmark" [size]="11" />Saved</span> }
      </span>
      <span class="txt">
        @if (g.category) { <span class="cat">{{ g.category.name }}</span> }
        <span class="big">{{ g.title }}</span>
        <span class="cap">{{ g.summary || (g.tools.length ? 'Made with ' + g.tools.join(', ') : '') }}</span>
      </span>
    </a>
  `,
  styles: `
    .reel{position:relative;aspect-ratio:9/16;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:14px;color:#fff;transition:transform .2s,box-shadow .2s;background-size:cover;background-position:center;box-shadow:var(--sh-sm)}
    .reel:hover{transform:translateY(-4px);box-shadow:var(--sh-lg)}
    .badges{display:flex;gap:6px;flex-wrap:wrap}
    .tag{display:inline-flex;align-items:center;gap:4px;background:rgba(0,0,0,.5);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.2);border-radius:999px;padding:3px 9px;font-size:11px;font-weight:600}
    .txt{display:flex;flex-direction:column;gap:6px}
    .cat{font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;opacity:.85}
    .big{font-size:clamp(17px,2.4vw,22px);font-weight:800;line-height:1.08;letter-spacing:-.03em;text-shadow:0 2px 12px rgba(0,0,0,.4)}
    .cap{font-size:13px;font-weight:500;line-height:1.35;opacity:.92;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-shadow:0 1px 8px rgba(0,0,0,.5)}
    @media (max-width:520px){.reel{padding:11px;border-radius:14px}.tag{font-size:10px;padding:2px 7px}.cat{font-size:10px}.big{font-size:15px;line-height:1.12}.cap{font-size:12px}.txt{gap:4px}}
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
