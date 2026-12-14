import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/auth.service';
import { AuthDialogService } from '../../core/auth-dialog.service';
import { LibraryService } from '../../core/library.service';
import { LibraryGuide } from '../../core/models';
import { errorMessage } from '../../core/api-error';
import { mediaUrl } from '../../core/config';

@Component({
  selector: 'app-guide',
  imports: [RouterLink],
  template: `
    <main class="wrap" style="padding:24px 0 72px">
      <a routerLink="/guides" class="back">← All guides</a>

      @if (notFound()) {
        <h1>Guide not found</h1>
        <p class="sub">It may have been taken down. <a routerLink="/guides">Browse the library</a>.</p>
      } @else if (error()) {
        <p class="msg err">{{ error() }}</p>
      } @else if (guide(); as g) {
        <header class="head">
          <div class="meta">
            @if (g.category) { <span class="pill">{{ g.category.name }}</span> }
            @if (g.access === 'free') { <span class="pill free">Free</span> }
          </div>
          <h1>{{ g.title }}</h1>
          @if (g.summary) { <p class="summary">{{ g.summary }}</p> }
          @if (g.tools.length) { <p class="tools">Made with {{ g.tools.join(', ') }}</p> }
          @if (auth.isSignedIn()) {
            <button type="button" class="btn-ghost" [disabled]="saving()" (click)="toggleSave(g)">{{ g.saved ? '★ Saved' : '☆ Save guide' }}</button>
          }
        </header>

        @if (g.locked) {
          <section class="locked">
            @if (g.posterUrl) { <img [src]="media(g.posterUrl)" alt="" class="poster" /> }
            <div>
              <h2>🔒 This guide is for members</h2>
              <p>Members get {{ what(g) }} to make it yourself.</p>
              @if (!auth.isSignedIn()) {
                <button type="button" class="cta" (click)="dialog.open('signup')">Join copycat.in</button>
                <p class="small">Already a member? <button type="button" class="link" (click)="dialog.open('signin')">Sign in</button></p>
              } @else {
                <p class="small">Membership opens soon. You'll be able to join right here.</p>
              }
            </div>
          </section>
        } @else {
          @if (g.posterUrl || g.media?.beforeUrl) {
            <section class="videos">
              @if (g.media?.beforeUrl) {
                <figure><figcaption>Before</figcaption><img [src]="media(g.media!.beforeUrl)" alt="Before" /></figure>
              }
              @if (g.posterUrl) {
                <figure><figcaption>Final</figcaption><img [src]="media(g.posterUrl)" alt="Final" /></figure>
              }
            </section>
          }

          @if (g.prompts?.length) {
            <section>
              <h2>Prompts</h2>
              @for (p of g.prompts; track p.id) {
                <div class="prompt">
                  <div class="row">
                    <strong>{{ p.label || 'Prompt ' + ($index + 1) }}</strong>
                    @if (p.tool) { <span class="pill">{{ p.tool }}</span> }
                    <button type="button" class="btn-ghost copy" (click)="copy(p.id, p.text)">{{ copied() === p.id ? 'Copied' : 'Copy' }}</button>
                  </div>
                  <pre>{{ p.text }}</pre>
                </div>
              }
            </section>
          }

          @if (g.steps?.length) {
            <section>
              <h2>Steps</h2>
              <ol class="steps">
                @for (s of g.steps; track s.id) {
                  <li>
                    <div class="row"><strong>{{ s.title }}</strong> @if (s.tool) { <span class="pill">{{ s.tool }}</span> }</div>
                    @if (s.body) { <p>{{ s.body }}</p> }
                  </li>
                }
              </ol>
            </section>
          }
        }
      } @else {
        <p class="sub">Loading…</p>
      }
    </main>
  `,
  styles: `
    .back{display:inline-block;color:var(--muted);font-size:14px;margin-bottom:18px}
    h1{margin:8px 0 10px;font-size:clamp(30px,6vw,44px);line-height:1.05;letter-spacing:-.04em;font-weight:900}
    h2{font-size:22px;letter-spacing:-.03em;margin:32px 0 12px}
    .meta{display:flex;gap:6px}
    .pill{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:2px 10px;font-size:12px;font-weight:600;color:var(--muted)}
    .pill.free{border-color:var(--red);color:var(--red)}
    .summary{color:var(--muted);font-size:17px;margin:0 0 8px;max-width:680px}
    .tools{color:var(--faint);font-size:14px;margin:0 0 14px}
    .locked{margin-top:28px;display:flex;gap:20px;align-items:flex-start;padding:24px;border:1px solid var(--line);border-radius:18px;background:var(--soft)}
    .locked h2{margin:0 0 8px}
    .locked p{color:var(--muted);margin:0 0 16px}
    .poster{width:140px;aspect-ratio:9/16;object-fit:cover;border-radius:12px;flex-shrink:0}
    @media (max-width:520px){.locked{flex-direction:column}.poster{width:120px}}
    .cta{padding:12px 22px;border-radius:12px;background:var(--red);color:#fff;font-weight:700;border:0}
    .small{font-size:13px;color:var(--faint)}
    .link{background:none;border:0;padding:0;color:var(--red);font-weight:600;font-size:inherit}
    .videos{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,280px));gap:16px;margin-top:24px}
    figure{margin:0}
    figcaption{font-size:13px;font-weight:600;color:var(--muted);margin-bottom:6px}
    figure img{display:block;width:100%;aspect-ratio:9/16;object-fit:cover;background:#111;border-radius:14px}
    .prompt{border:1px solid var(--line);border-radius:14px;padding:14px;margin-bottom:12px}
    .row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    .copy{margin-left:auto;padding:4px 12px;font-size:13px}
    pre{white-space:pre-wrap;word-break:break-word;font:14px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;background:var(--soft);border-radius:10px;padding:12px;margin:10px 0 0}
    .steps{padding-left:22px;margin:0}
    .steps li{margin-bottom:16px}
    .steps p{margin:6px 0 0;color:var(--muted);white-space:pre-line}
  `,
})
export class GuidePage {
  readonly slug = input.required<string>();

  protected auth = inject(AuthService);
  protected dialog = inject(AuthDialogService);
  private library = inject(LibraryService);
  private title = inject(Title);

  protected guide = signal<LibraryGuide | null>(null);
  protected notFound = signal(false);
  protected error = signal('');
  protected saving = signal(false);
  protected copied = signal('');
  protected media = mediaUrl;

  /** "3 prompts and 5 steps", or whichever of the two the guide has. */
  protected what(g: LibraryGuide): string {
    const n = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
    const parts = [g.promptCount ? n(g.promptCount, 'prompt') : '', g.stepCount ? n(g.stepCount, 'step') : ''].filter(Boolean);
    return parts.length ? parts.join(' and ') : 'the prompts and steps';
  }

  constructor() {
    // Reload when the guide changes or the person signs in or out.
    effect(() => {
      const slug = this.slug();
      this.auth.user()?.id;
      untracked(() => void this.load(slug));
    });
  }

  private async load(slug: string): Promise<void> {
    this.notFound.set(false);
    this.error.set('');
    await this.auth.load();
    try {
      const g = await this.library.guide(slug);
      this.guide.set(g);
      this.title.setTitle(`${g.title} · copycat.in`);
    } catch (err) {
      if (err instanceof HttpErrorResponse && err.status === 404) this.notFound.set(true);
      else this.error.set(errorMessage(err));
    }
  }

  async toggleSave(g: LibraryGuide): Promise<void> {
    this.saving.set(true);
    try {
      await this.library.setSaved(g.id, !g.saved);
      this.guide.set({ ...g, saved: !g.saved });
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.saving.set(false);
    }
  }

  async copy(id: string, text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.copied.set(id);
      setTimeout(() => this.copied() === id && this.copied.set(''), 1500);
    } catch {
      /* clipboard blocked: the text is still selectable */
    }
  }
}
