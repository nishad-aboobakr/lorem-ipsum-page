import { Component, input } from '@angular/core';
import { GuideInput } from './admin.models';
import { mediaUrl } from '../core/config';
import { GuideSections } from '../shared/guide-sections';

/** Shows a guide the way a member with access will see it, using the same sections as the live page. */
@Component({
  selector: 'app-guide-preview',
  imports: [GuideSections],
  template: `
    @let g = guide();
    <article class="preview">
      <p class="label"><span class="badge badge-info plain">Preview · how members will see it</span></p>
      <div class="hero">
        <div class="pics">
          @if (g.media.posterUrl) {
            <figure><img [src]="media(g.media.posterUrl)" alt="Final" /><figcaption>After</figcaption></figure>
          } @else {
            <p class="missing">No thumbnail yet.</p>
          }
          @if (g.media.beforeUrl) {
            <figure><img [src]="media(g.media.beforeUrl)" alt="Before" /><figcaption>Before</figcaption></figure>
          }
        </div>
        <div>
          <p class="meta">{{ categoryName() || 'No category' }} · {{ g.access === 'free' ? 'Free' : 'Members only' }}</p>
          <h1>{{ g.title || 'Untitled guide' }}</h1>
          @if (g.summary) { <p class="summary">{{ g.summary }}</p> }
          @if (g.tools.length) { <p class="meta">Made with {{ g.tools.join(', ') }}</p> }
          @if (g.stats.length) {
            <div class="stats">@for (s of g.stats; track $index) { <div><strong>{{ s.value }}</strong><span>{{ s.label }}</span></div> }</div>
          }
          @if (g.media.reelUrl) { <p class="meta">Reel link: {{ g.media.reelUrl }}</p> }
        </div>
      </div>
      <app-guide-sections [data]="g" [nav]="false" />
    </article>
  `,
  styles: `
    .preview{border:1px dashed var(--line);border-radius:16px;padding:24px}
    .label{margin:0 0 14px}
    .hero{display:grid;gap:20px;padding-bottom:20px;border-bottom:1px solid var(--line)}
    @media (min-width:760px){.hero{grid-template-columns:auto 1fr;align-items:center}}
    .pics{display:flex;gap:10px}
    figure{margin:0;width:150px}
    figcaption{font-size:12px;font-weight:600;color:var(--text-3);margin-top:6px;text-align:center}
    img{display:block;width:100%;aspect-ratio:9/16;background:#101828;border-radius:14px;object-fit:cover}
    h1{margin:0 0 8px;font-size:clamp(24px,4vw,34px);letter-spacing:-.03em;font-weight:800;line-height:1.1}
    .meta{color:var(--text-3);font-size:14px;margin:0 0 8px;word-break:break-all}
    .summary{color:var(--text-2);margin:0 0 12px;font-size:16px}
    .missing{color:var(--warn);font-size:14px;background:var(--warn-50);padding:10px 12px;border-radius:10px}
    .stats{display:flex;gap:16px;flex-wrap:wrap;margin:12px 0}
    .stats div{display:flex;flex-direction:column}
    .stats strong{font-size:22px;font-weight:800}
    .stats span{font-size:12px;color:var(--text-3);text-transform:uppercase;letter-spacing:.05em}
  `,
})
export class GuidePreview {
  readonly guide = input.required<GuideInput>();
  readonly categoryName = input('');
  protected media = mediaUrl;
}
