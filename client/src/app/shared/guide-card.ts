import { Component, computed, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LibraryGuide } from '../core/models';
import { mediaUrl } from '../core/config';
import { Icon } from './icon';

/** Flat brand colours for a guide without a poster: background and text. */
const COVERS: [string, string][] = [
  ['#101828', '#ffffff'],
  ['#ffffff', '#101828'],
  ['#e11d2e', '#ffffff'],
  ['#f8f9fb', '#101828'],
];

/** A guide in the library grid: its poster (or a flat title cover), then the title and what is free. */
@Component({
  selector: 'app-guide-card',
  imports: [RouterLink, Icon, DatePipe],
  template: `
    @let g = guide();
    <a [routerLink]="['/guides', g.slug]" class="card-link">
      <span class="cover" [style.background]="cover()[0]" [style.color]="cover()[1]">
        @if (g.posterUrl) { <img [src]="poster()" alt="" loading="lazy" /> }
        <span class="badges">
          @if (g.access === 'free') { <span class="tag tag-free">FREE</span> }
          @else if (g.locked) { <span class="tag tag-plain"><app-icon name="lock" [size]="11" />Locked</span> }
          @if (g.freeUntil) { <span class="tag tag-plain">Ends {{ g.freeUntil | date: 'MMM d' }}</span> }
          @if (g.saved) { <span class="tag tag-plain"><app-icon name="bookmark" [size]="11" />Saved</span> }
        </span>
        @if (!g.posterUrl) { <span class="big">{{ g.title }}</span> }
      </span>
      <span class="name">{{ g.title }}</span>
      @if (g.freeNote || g.summary) { <span class="line">{{ g.freeNote || g.summary }}</span> }
      <span class="meta">
        @if (g.category) { <strong>{{ g.category.name }}</strong><span aria-hidden="true">·</span> }
        <span>{{ g.stepCount }} {{ g.stepCount === 1 ? 'step' : 'steps' }}</span>
      </span>
    </a>
  `,
  styles: `
    .card-link{display:flex;flex-direction:column;gap:8px;min-width:0}
    .cover{position:relative;aspect-ratio:4/5;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:14px;border:1px solid var(--line);transition:border-color .15s}
    .card-link:hover .cover{border-color:var(--line-2)}
    .cover img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 20%}
    .badges{position:relative;display:flex;gap:6px;flex-wrap:wrap}
    .tag{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:3px 9px;font-size:11px;font-weight:700}
    .tag-free{background:var(--brand);color:#fff}
    .tag-plain{background:#fff;color:var(--fg);border:1px solid var(--line-2)}
    .big{position:relative;font-size:clamp(17px,2.2vw,22px);font-weight:800;line-height:1.08;letter-spacing:-.03em}
    .name{font-size:16px;font-weight:700;line-height:1.3;color:var(--fg)}
    .line{font-size:14px;color:var(--text-2);line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
    .meta{display:flex;flex-wrap:wrap;gap:2px 6px;font-size:13px;color:var(--text-3)}
    .meta>*{white-space:nowrap}
    .meta strong{color:var(--fg);font-weight:600}
    @media (max-width:520px){.cover{padding:10px;border-radius:14px}.tag{font-size:10px;padding:2px 7px}.big{font-size:15px}.name{font-size:15px}.line{font-size:13px}}
  `,
})
export class GuideCard {
  readonly guide = input.required<LibraryGuide>();

  protected poster = computed(() => mediaUrl(this.guide().posterUrl));

  protected cover = computed(() => {
    let hash = 0;
    for (const ch of this.guide().slug) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    return COVERS[hash % COVERS.length];
  });
}
