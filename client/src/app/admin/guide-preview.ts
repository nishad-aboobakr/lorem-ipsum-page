import { Component, input, signal } from '@angular/core';
import { GuideInput } from './admin.models';
import { mediaUrl } from '../core/config';

/** Shows a guide roughly the way a member will see it. */
@Component({
  selector: 'app-guide-preview',
  template: `
    @let g = guide();
    <article class="preview">
      <p class="label"><span class="badge badge-info plain">Preview · how members will see it</span></p>
      <h1>{{ g.title || 'Untitled guide' }}</h1>
      <p class="meta">
        {{ categoryName() || 'No category' }} · {{ g.access === 'free' ? 'Free' : 'Members only' }}
        @if (g.tools.length) { · {{ g.tools.join(', ') }} }
      </p>
      @if (g.summary) { <p class="summary">{{ g.summary }}</p> }

      <div class="videos">
        @if (g.media.beforeUrl) {
          <figure><figcaption>Before</figcaption><img [src]="media(g.media.beforeUrl)" alt="Before" /></figure>
        }
        @if (g.media.posterUrl) {
          <figure><figcaption>Final</figcaption><img [src]="media(g.media.posterUrl)" alt="Final" /></figure>
        } @else {
          <p class="missing">No thumbnail yet.</p>
        }
      </div>

      @if (g.prompts.length) {
        <h2>Prompts</h2>
        @for (p of g.prompts; track $index; let i = $index) {
          <div class="prompt">
            <div class="prompt-head">
              <strong>{{ p.label || 'Prompt ' + (i + 1) }}</strong>
              @if (p.tool) { <span class="tool">{{ p.tool }}</span> }
              <button type="button" class="btn btn-secondary btn-sm copy" (click)="copy(p.text, i)">{{ copied() === i ? 'Copied' : 'Copy' }}</button>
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
    .label{margin:0 0 14px}
    h1{margin:0 0 8px;font-size:clamp(24px,4vw,32px);letter-spacing:-.03em;font-weight:700;line-height:1.15}
    .meta{color:var(--text-3);font-size:14px;margin:0 0 12px}
    .summary{color:var(--text-2);margin:0 0 20px;font-size:16px}
    .videos{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:8px}
    figure{margin:0;flex:1;min-width:180px;max-width:260px}
    figcaption{font-size:13px;font-weight:600;color:var(--text-3);margin-bottom:6px}
    img{display:block;width:100%;aspect-ratio:9/16;background:#101828;border-radius:14px;object-fit:cover}
    .missing{color:var(--warn);font-size:14px;background:var(--warn-50);padding:10px 12px;border-radius:10px}
    h2{font-size:18px;font-weight:600;margin:28px 0 12px}
    .prompt{border:1px solid var(--line);border-radius:12px;margin-bottom:10px;overflow:hidden}
    .prompt-head{display:flex;align-items:center;gap:8px;padding:8px 10px 8px 14px;background:var(--soft);border-bottom:1px solid var(--line)}
    .copy{margin-left:auto}
    pre{white-space:pre-wrap;word-break:break-word;margin:0;padding:14px;font:13px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace}
    .tool{font-size:12px;font-weight:500;border-radius:999px;padding:2px 8px;background:var(--hover);color:var(--text-2);margin-left:6px}
    .steps{padding-left:20px;margin:0}
    .steps li{margin-bottom:14px;padding-left:4px}
    .steps li::marker{font-weight:700}
    .steps p{margin:4px 0 0;color:var(--text-2);white-space:pre-wrap}
  `,
})
export class GuidePreview {
  readonly guide = input.required<GuideInput>();
  readonly categoryName = input('');
  protected copied = signal<number | null>(null);
  protected media = mediaUrl;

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
