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
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-guide',
  imports: [RouterLink, Icon],
  template: `
    <div class="container page">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a routerLink="/guides">Guides</a><app-icon name="chevron-right" [size]="14" />
        <span>{{ guide()?.title || 'Guide' }}</span>
      </nav>

      @if (notFound()) {
        <div class="empty">
          <div class="ic"><app-icon name="film" [size]="22" /></div>
          <h3>Guide not found</h3>
          <p>It may have been taken down or moved.</p>
          <a routerLink="/guides" class="btn btn-secondary">Browse all guides</a>
        </div>
      } @else if (error()) {
        <div class="alert alert-error" role="alert"><app-icon name="alert" />{{ error() }}</div>
      } @else if (guide(); as g) {
        <div class="layout">
          <aside class="media">
            @if (g.posterUrl || g.media?.beforeUrl) {
              @if (g.media?.beforeUrl && g.posterUrl && !g.locked) {
                <div class="seg view" role="tablist">
                  <button type="button" [class.on]="!showBefore()" (click)="showBefore.set(false)">Final</button>
                  <button type="button" [class.on]="showBefore()" (click)="showBefore.set(true)">Before</button>
                </div>
              }
              <img [src]="media(showBefore() && g.media?.beforeUrl ? g.media!.beforeUrl : g.posterUrl || g.media!.beforeUrl)" [alt]="showBefore() ? 'Before' : 'Finished reel'" class="poster" />
            } @else {
              <div class="poster ph"><app-icon name="image" [size]="32" /></div>
            }
          </aside>

          <article class="content">
            <div class="meta">
              @if (g.category) { <span class="badge plain">{{ g.category.name }}</span> }
              @if (g.access === 'free') { <span class="badge badge-ok">Free</span> } @else { <span class="badge badge-brand">Members</span> }
            </div>
            <h1>{{ g.title }}</h1>
            @if (g.summary) { <p class="lead">{{ g.summary }}</p> }

            <div class="facts">
              <span><app-icon name="sparkles" [size]="16" />{{ g.promptCount }} {{ g.promptCount === 1 ? 'prompt' : 'prompts' }}</span>
              <span><app-icon name="film" [size]="16" />{{ g.stepCount }} {{ g.stepCount === 1 ? 'step' : 'steps' }}</span>
              @if (g.tools.length) { <span><app-icon name="settings" [size]="16" />{{ g.tools.join(', ') }}</span> }
            </div>

            <div class="actions">
              @if (auth.isSignedIn()) {
                <button type="button" class="btn" [class.btn-dark]="g.saved" [class.btn-secondary]="!g.saved" [disabled]="saving()" (click)="toggleSave(g)">
                  <app-icon name="bookmark" [size]="16" />{{ g.saved ? 'Saved' : 'Save guide' }}
                </button>
              } @else {
                <button type="button" class="btn btn-secondary" (click)="dialog.open('signin')"><app-icon name="bookmark" [size]="16" />Sign in to save</button>
              }
            </div>

            @if (g.locked) {
              <section class="card locked">
                <span class="lock-ic"><app-icon name="lock" [size]="22" /></span>
                <h2>This guide is for members</h2>
                <p>Members get {{ what(g) }} to make this reel yourself.</p>
                @if (!auth.isSignedIn()) {
                  <div class="row center">
                    <button type="button" class="btn btn-primary" (click)="dialog.open('signup')">Create free account</button>
                    <button type="button" class="btn btn-secondary" (click)="dialog.open('signin')">Sign in</button>
                  </div>
                } @else {
                  <p class="small muted">Membership is opening soon. You'll be able to join right here.</p>
                }
              </section>
            } @else {
              @if (g.prompts?.length) {
                <section class="sec">
                  <h2>Prompts</h2>
                  @for (p of g.prompts; track p.id) {
                    <div class="prompt">
                      <div class="p-head">
                        <strong>{{ p.label || 'Prompt ' + ($index + 1) }}</strong>
                        @if (p.tool) { <span class="badge plain">{{ p.tool }}</span> }
                        <button type="button" class="btn btn-sm" [class.btn-dark]="copied() === p.id" [class.btn-secondary]="copied() !== p.id" (click)="copy(p.id, p.text)">
                          <app-icon [name]="copied() === p.id ? 'check' : 'copy'" [size]="14" />{{ copied() === p.id ? 'Copied' : 'Copy' }}
                        </button>
                      </div>
                      <pre>{{ p.text }}</pre>
                    </div>
                  }
                </section>
              }

              @if (g.steps?.length) {
                <section class="sec">
                  <h2>Steps</h2>
                  <ol class="steps">
                    @for (s of g.steps; track s.id; let i = $index) {
                      <li>
                        <span class="n">{{ i + 1 }}</span>
                        <div>
                          <div class="s-head"><strong>{{ s.title }}</strong>@if (s.tool) { <span class="badge plain">{{ s.tool }}</span> }</div>
                          @if (s.body) { <p>{{ s.body }}</p> }
                        </div>
                      </li>
                    }
                  </ol>
                </section>
              }
            }
          </article>
        </div>
      } @else {
        <div class="layout">
          <div class="skel poster"></div>
          <div class="stack"><div class="skel" style="height:40px;width:70%"></div><div class="skel" style="height:18px"></div><div class="skel" style="height:18px;width:60%"></div></div>
        </div>
      }
    </div>
  `,
  styles: `
    .layout{display:grid;gap:32px;margin-top:12px}
    @media (min-width:860px){.layout{grid-template-columns:340px 1fr;gap:48px;align-items:start}.media{position:sticky;top:88px}}
    .view{display:flex;margin-bottom:12px}
    .view button{flex:1}
    .poster{width:100%;max-width:340px;aspect-ratio:9/16;object-fit:cover;border-radius:18px;background:#101828;box-shadow:var(--sh-lg)}
    .ph{display:flex;align-items:center;justify-content:center;color:#667085}
    @media (max-width:859px){.poster{max-width:260px}}
    .meta{display:flex;gap:8px;margin-bottom:12px}
    h1{font-size:clamp(28px,4.4vw,40px);font-weight:700;letter-spacing:-.035em;line-height:1.1;margin-bottom:12px}
    .facts{display:flex;gap:20px;flex-wrap:wrap;margin:20px 0;padding:14px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line);font-size:14px;color:var(--text-2)}
    .facts span{display:flex;align-items:center;gap:6px}
    .facts app-icon{color:var(--text-3)}
    .actions{margin-bottom:8px}
    .locked{margin-top:24px;text-align:center;padding:36px 24px;background:var(--soft)}
    .lock-ic{width:48px;height:48px;border-radius:12px;background:#fff;border:1px solid var(--line);display:inline-flex;align-items:center;justify-content:center;margin-bottom:14px}
    .locked h2{font-size:20px;font-weight:600;margin-bottom:6px}
    .locked p{color:var(--text-2);margin-bottom:18px}
    .center{justify-content:center}
    .sec{margin-top:36px}
    .sec h2{font-size:20px;font-weight:600;margin-bottom:14px}
    .prompt{border:1px solid var(--line);border-radius:14px;margin-bottom:12px;overflow:hidden;background:#fff}
    .p-head{display:flex;align-items:center;gap:8px;padding:10px 12px 10px 16px;border-bottom:1px solid var(--line);background:var(--soft)}
    .p-head .btn{margin-left:auto}
    pre{margin:0;padding:16px;white-space:pre-wrap;word-break:break-word;font:14px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace;color:#1d2939}
    .steps{list-style:none;padding:0;margin:0}
    .steps li{display:flex;gap:16px;position:relative;padding-bottom:24px}
    .steps li:not(:last-child)::before{content:"";position:absolute;left:15px;top:34px;bottom:4px;width:2px;background:var(--line)}
    .n{width:32px;height:32px;border-radius:50%;background:var(--fg);color:#fff;font-size:14px;font-weight:700;display:flex;align-items:center;justify-content:center;flex:none}
    .s-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-height:32px}
    .steps p{margin-top:4px;color:var(--text-2);white-space:pre-line}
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
  protected showBefore = signal(false);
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
    this.showBefore.set(false);
    await this.auth.load();
    try {
      const g = await this.library.guide(slug);
      this.guide.set(g);
      this.title.setTitle(`${g.title} · copycat.video`);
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
