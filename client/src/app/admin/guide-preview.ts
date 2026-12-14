import { Component, input, signal } from '@angular/core';
import { GuideInput } from './admin.models';

/** Shows a guide roughly the way a member will see it (phase 5 builds the real page). */
@Component({
  selector: 'app-guide-preview',
  template: `
    @let g = guide();
    <article class="preview">
      <p class="label">Preview</p>
      <h1>{{ g.title || 'Untitled guide' }}</h1>
      <p class="meta">
        {{ categoryName() || 'No category' }} · {{ g.access === 'free' ? 'Free' : 'Members only' }}
        @if (g.tools.length) { · {{ g.tools.join(', ') }} }
      </p>
      @if (g.summary) { <p class="summary">{{ g.summary }}</p> }

      <div class="videos">
        @if (g.media.beforeUrl) {
          <figure><figcaption>Starting clip</figcaption><video [src]="g.media.beforeUrl" controls playsinline preload="metadata"></video></figure>
        }
        @if (g.media.videoUrl) {
          <figure><figcaption>Final video</figcaption>
            <video [src]="g.media.videoUrl" [poster]="g.media.posterUrl || null" controls playsinline preload="metadata"></video>
          </figure>
        } @else {
          <p class="missing">No final video yet.</p>
        }
      </div>

      @if (g.prompts.length) {
        <h2>Prompts</h2>
        @for (p of g.prompts; track $index; let i = $index) {
          <div class="prompt">
            <div class="prompt-head">
              <strong>{{ p.label || 'Prompt ' + (i + 1) }}</strong>
              @if (p.tool) { <span class="tool">{{ p.tool }}</span> }
              <button type="button" class="btn-ghost copy" (click)="copy(p.text, i)">{{ copied() === i ? 'Copied' : 'Copy' }}</button>
            </div>
            <pre>{{ p.text }}</pre>
          </div>
        }
      }

      @if (g.steps.length) {
        <h2>Steps</h2>
        <ol class="steps">
          @for (s of g.steps; track $index) {
            <li>
              <strong>{{ s.title }}</strong>
              @if (s.tool) { <span class="tool">{{ s.tool }}</span> }
              @if (s.body) { <p>{{ s.body }}</p> }
            </li>
          }
        </ol>
      }
    </article>
  `,
  styles: `
    .preview{border:1px dashed var(--line);border-radius:16px;padding:24px;max-width:756px}
    .label{margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--faint)}
    h1{margin:0 0 6px;font-size:clamp(26px,5vw,36px);letter-spacing:-.04em;font-weight:900;line-height:1.1}
    .meta{color:var(--faint);font-size:14px;margin:0 0 12px}
    .summary{color:var(--muted);margin:0 0 16px}
    .videos{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:8px}
    figure{margin:0;flex:1;min-width:200px;max-width:320px}
    figcaption{font-size:13px;font-weight:600;color:var(--faint);margin-bottom:6px}
    video{width:100%;aspect-ratio:9/16;background:#111;border-radius:12px;object-fit:cover}
    .missing{color:var(--red);font-size:14px}
    h2{font-size:20px;letter-spacing:-.02em;margin:24px 0 10px}
    .prompt{border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin-bottom:10px}
    .prompt-head{display:flex;align-items:center;gap:8px}
    .copy{margin-left:auto;padding:4px 10px;font-size:13px}
    pre{white-space:pre-wrap;word-break:break-word;margin:10px 0 0;font-size:13px;background:var(--soft);border-radius:8px;padding:10px}
    .tool{font-size:12px;font-weight:600;border-radius:999px;padding:2px 8px;background:#f4f4f5;color:var(--muted);margin-left:6px}
    .steps{padding-left:20px}
    .steps li{margin-bottom:12px}
    .steps p{margin:4px 0 0;color:var(--muted);white-space:pre-wrap}
  `,
})
export class GuidePreview {
  readonly guide = input.required<GuideInput>();
  readonly categoryName = input('');
  protected copied = signal<number | null>(null);

  async copy(text: string, index: number): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.copied.set(index);
      setTimeout(() => this.copied.set(null), 1500);
    } catch {
      /* clipboard blocked; nothing to do */
    }
  }
}
