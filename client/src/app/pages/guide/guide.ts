import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/auth.service';
import { AuthDialogService } from '../../core/auth-dialog.service';
import { LibraryService } from '../../core/library.service';
import { LibraryGuide } from '../../core/models';
import { errorMessage } from '../../core/api-error';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, mediaUrl } from '../../core/config';
import { SITE_NAME, SITE_URL, SeoService } from '../../core/seo.service';
import { Icon } from '../../shared/icon';
import { GuideSections } from '../../shared/guide-sections';

@Component({
  selector: 'app-guide',
  imports: [RouterLink, Icon, GuideSections, DatePipe],
  template: `
    <div class="container page">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a routerLink="/guides">Guides</a><app-icon name="chevron-right" [size]="14" />
        @if (guide()?.category; as c) { <a routerLink="/guides" [queryParams]="{ topic: c.slug }">{{ c.name }}</a><app-icon name="chevron-right" [size]="14" /> }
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
        <header class="hero">
          <div class="media">
            <div class="poster-wrap">
              @if (g.posterUrl || g.media?.beforeUrl) {
                <img [src]="media(showBefore() && g.media?.beforeUrl ? g.media!.beforeUrl : g.posterUrl || g.media!.beforeUrl)" [alt]="showBefore() ? 'Before' : 'Finished reel'" class="poster" />
              } @else {
                <div class="poster ph"><app-icon name="image" [size]="32" /></div>
              }
              @if (g.media?.beforeUrl && g.posterUrl && !g.locked) {
                <div class="flip" role="tablist" aria-label="Show">
                  <button type="button" role="tab" [class.on]="showBefore()" (click)="showBefore.set(true)">Before</button>
                  <button type="button" role="tab" [class.on]="!showBefore()" (click)="showBefore.set(false)">After</button>
                </div>
              }
            </div>
            @if (g.reelUrl) {
              <a class="btn btn-secondary btn-block watch" [href]="g.reelUrl" target="_blank" rel="noopener noreferrer"><app-icon name="play" [size]="16" />Watch the reel</a>
            }
          </div>

          <div class="intro">
            <div class="meta">
              @if (g.access === 'free') { <span class="badge badge-free">Free guide</span> } @else if (g.locked) { <span class="badge plain">Locked</span> }
              @if (g.category) { <span class="badge plain">{{ g.category.name }}</span> }
              @if (g.updatedAt || g.publishedAt) { <span class="badge plain muted-b">Checked {{ (g.updatedAt || g.publishedAt) | date: 'MMM d, y' }}</span> }
            </div>
            <h1>{{ g.title }}</h1>
            @if (g.summary) { <p class="lead">{{ g.summary }}</p> }

            @if (g.freeNote || g.freeUntil || g.tools.length) {
              <div class="free-box">
                @if (g.freeNote || g.freeUntil) {
                  <span class="fb-lbl">What's free</span>
                  @if (g.freeNote) { <p class="fb-note">{{ g.freeNote }}</p> }
                  @if (g.freeUntil) { <p class="fb-until"><app-icon name="clock" [size]="15" />Free until {{ g.freeUntil | date: 'MMMM d, y' }}</p> }
                }
                @if (g.tools.length) {
                  <div class="tools"><span class="t-label">Tools</span>@for (t of g.tools; track t) { <span class="chip">{{ t }}</span> }</div>
                }
              </div>
            }

            <div class="numbers">
              @for (st of stats(g); track $index) {
                <div class="num"><strong>{{ st.value }}</strong><span>{{ st.label }}</span></div>
              }
            </div>

            <div class="actions">
              @if (g.locked) {
                @if (auth.isSignedIn()) {
                  <a routerLink="/join" class="btn btn-primary">Unlock this guide</a>
                } @else {
                  <button type="button" class="btn btn-primary" (click)="dialog.open('signup', '/join')">Unlock this guide</button>
                }
              } @else {
                <a href="#guide-body" class="btn btn-primary" (click)="start($event)">Start the guide<app-icon name="arrow-down" [size]="16" /></a>
              }
              @if (auth.isSignedIn()) {
                <button type="button" class="btn" [class.btn-dark]="g.saved" [class.btn-secondary]="!g.saved" [disabled]="saving()" (click)="toggleSave(g)">
                  <app-icon name="bookmark" [size]="16" />{{ g.saved ? 'Saved' : 'Save' }}
                </button>
              } @else {
                <button type="button" class="btn btn-secondary" (click)="dialog.open('signin')"><app-icon name="bookmark" [size]="16" />Save</button>
              }
              <button type="button" class="btn btn-secondary" (click)="share(g)"><app-icon [name]="shared() ? 'check' : 'link'" [size]="16" />{{ shared() ? 'Link copied' : 'Share' }}</button>
            </div>
          </div>
        </header>

        <div class="body" id="guide-body">
          <app-guide-sections [data]="g" [nav]="!g.locked" />

          @if (g.locked) {
            <section class="locked">
              <div class="l-text">
                <span class="lock-ic"><app-icon name="lock" [size]="20" /></span>
                <h2>Get the full breakdown</h2>
                <p>Members open every guide, with the exact prompts to copy and each step in order.</p>
                @if (auth.isSignedIn()) {
                  <a routerLink="/join" class="btn btn-primary btn-lg">See membership plans</a>
                } @else {
                  <div class="row">
                    <button type="button" class="btn btn-primary btn-lg" (click)="dialog.open('signup', '/join')">Create account and join</button>
                    <button type="button" class="btn btn-secondary btn-lg" (click)="dialog.open('signin')">Sign in</button>
                  </div>
                }
              </div>
              <ul class="inside">
                @for (item of inside(g); track item) { <li><app-icon name="check" [size]="16" />{{ item }}</li> }
              </ul>
            </section>
          }

          <section class="follow">
            <div>
              <h2>Got it working? Tomorrow's tool is next.</h2>
              <p>One free AI tool a day on Instagram, in Malayalam.</p>
            </div>
            <a [href]="instagram" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-lg">Follow {{ handle }}</a>
          </section>
        </div>
      } @else {
        <div class="hero">
          <div class="skel poster"></div>
          <div class="stack"><div class="skel" style="height:40px;width:70%"></div><div class="skel" style="height:18px"></div><div class="skel" style="height:18px;width:60%"></div></div>
        </div>
      }
    </div>
  `,
  styles: `
    .crumbs a+app-icon{color:var(--text-3)}
    .hero{display:grid;grid-template-columns:minmax(0,1fr);gap:28px;margin-top:12px;padding-bottom:36px;border-bottom:1px solid var(--line)}
    .intro{min-width:0}
    @media (min-width:860px){.hero{grid-template-columns:320px 1fr;gap:56px;align-items:center}}
    .media{display:flex;flex-direction:column;gap:12px;align-items:center}
    .poster-wrap{position:relative;width:100%;max-width:320px}
    .poster{width:100%;aspect-ratio:9/16;object-fit:cover;border-radius:22px;background:#101828;box-shadow:0 24px 48px -12px rgba(16,24,40,.28);display:block}
    .ph{display:flex;align-items:center;justify-content:center;color:#667085}
    @media (max-width:859px){.poster-wrap,.watch{max-width:240px}}
    .watch{max-width:320px}
    .flip{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);display:flex;padding:4px;border-radius:999px;background:rgba(16,24,40,.6);backdrop-filter:blur(8px)}
    .flip button{border:0;background:none;color:rgba(255,255,255,.8);font:600 13px/1 inherit;padding:8px 16px;border-radius:999px;cursor:pointer}
    .flip button.on{background:#fff;color:var(--fg)}
    .meta{display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap}
    h1{font-size:clamp(30px,4.8vw,46px);font-weight:800;letter-spacing:-.04em;line-height:1.05;margin-bottom:14px}
    .lead{font-size:17px;color:var(--text-2);max-width:620px}
    .badge-free{background:var(--brand);color:#fff;font-weight:700}
    .muted-b{color:var(--text-2)}
    .free-box{margin-top:20px;padding:16px 18px;border:1px solid var(--line);border-radius:14px;background:var(--canvas);max-width:620px;display:flex;flex-direction:column;gap:8px}
    .fb-lbl{font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--text-3)}
    .fb-note{font-size:16px;font-weight:600;color:var(--ok)}
    .fb-until{display:flex;align-items:center;gap:6px;font-size:14px;font-weight:600;color:var(--fg)}
    .tools{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    .t-label{font-size:13px;color:var(--text-3);margin-right:4px}
    .chip{font-size:13px;font-weight:600;padding:4px 10px;border-radius:999px;background:var(--hover);color:var(--text-2)}
    .numbers{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:1px;margin:24px 0;background:var(--line);border:1px solid var(--line);border-radius:14px;overflow:hidden;max-width:560px}
    .num{background:#fff;padding:14px 16px;display:flex;flex-direction:column;gap:2px}
    .num strong{font-size:24px;font-weight:800;letter-spacing:-.03em;line-height:1.1}
    .num span{font-size:12px;color:var(--text-3);text-transform:uppercase;letter-spacing:.05em;font-weight:600}
    .actions{display:flex;gap:8px;flex-wrap:wrap}
    @media (max-width:520px){
      .hero{gap:22px;padding-bottom:28px}
      .lead{font-size:16px}
      .numbers{grid-template-columns:repeat(2,minmax(0,1fr));margin:20px 0}
      .num:last-child:nth-child(odd){grid-column:1/-1}
      .num{padding:12px 14px}
      .num strong{font-size:20px}
      .num span{font-size:11px}
      .actions>*{flex:1 1 0;justify-content:center}
      .actions>:first-child{flex:1 1 100%}
      .locked{padding:24px 20px;margin-top:32px}
    }
    .body{max-width:820px;margin:0 auto;padding-top:8px}
    .locked{margin-top:40px;border-radius:20px;background:#0c111d;color:#fff;padding:32px;display:grid;gap:24px;position:relative;overflow:hidden}
    .follow{margin:56px 0 0;padding:28px 32px;border-radius:20px;background:#101828;color:#fff;display:flex;gap:20px;align-items:center;justify-content:space-between;flex-wrap:wrap}
    .follow h2{font-size:22px;font-weight:700;margin-bottom:6px}
    .follow p{color:#d0d5dd}
    @media (min-width:720px){.locked{grid-template-columns:1.2fr 1fr;align-items:center}}
    .lock-ic{width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,.1);display:inline-flex;align-items:center;justify-content:center;margin-bottom:14px}
    .locked h2{font-size:24px;font-weight:700;letter-spacing:-.02em;margin-bottom:6px}
    .locked p{color:#d0d5dd;margin-bottom:20px}
    .locked .btn-secondary{background:transparent;color:#fff;border-color:rgba(255,255,255,.24)}
    .inside{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px;position:relative}
    .inside li{display:flex;align-items:center;gap:10px;font-size:15px;color:#f2f4f7}
    .inside app-icon{color:#fda4ae}
    .row{display:flex;gap:8px;flex-wrap:wrap}
  `,
})
export class GuidePage {
  readonly slug = input.required<string>();

  protected auth = inject(AuthService);
  protected dialog = inject(AuthDialogService);
  private library = inject(LibraryService);
  private seo = inject(SeoService);

  protected guide = signal<LibraryGuide | null>(null);
  protected notFound = signal(false);
  protected error = signal('');
  protected saving = signal(false);
  protected showBefore = signal(false);
  protected media = mediaUrl;

  protected shared = signal(false);
  protected instagram = INSTAGRAM_URL;
  protected handle = INSTAGRAM_HANDLE;

  /** The guide's own numbers, or counts of what's inside when none are set. */
  protected stats(g: LibraryGuide): { value: string; label: string }[] {
    if (g.stats?.length) return g.stats;
    const out = [
      { value: String(g.promptCount), label: g.promptCount === 1 ? 'Prompt' : 'Prompts' },
      { value: String(g.stepCount), label: g.stepCount === 1 ? 'Step' : 'Steps' },
    ];
    if (g.counts?.stills) out.push({ value: String(g.counts.stills), label: 'Frames' });
    if (g.tools.length) out.push({ value: String(g.tools.length), label: g.tools.length === 1 ? 'Tool' : 'Tools' });
    return out;
  }

  /** What a member gets in this guide, for the locked panel. */
  protected inside(g: LibraryGuide): string[] {
    const n = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
    const c = g.counts;
    return [
      c?.stills ? n(c.stills, 'key frame with notes', 'key frames with notes') : '',
      c?.beats ? `A ${c.beats}-moment timeline of the edit` : '',
      g.promptCount ? n(g.promptCount, 'prompt to copy', 'prompts to copy') : '',
      g.stepCount ? n(g.stepCount, 'step, in order', 'steps, in order') : '',
      c?.takeaways ? 'Why it works, point by point' : '',
      c?.downloads ? n(c.downloads, 'file to download', 'files to download') : '',
    ].filter(Boolean);
  }

  protected start(event: Event): void {
    event.preventDefault();
    document.getElementById('guide-body')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async share(g: LibraryGuide): Promise<void> {
    const url = `${location.origin}/guides/${g.slug}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: g.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      this.shared.set(true);
      setTimeout(() => this.shared.set(false), 1800);
    } catch {
      /* cancelled or blocked */
    }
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
      this.describe(g);
    } catch (err) {
      if (err instanceof HttpErrorResponse && err.status === 404) this.notFound.set(true);
      else this.error.set(errorMessage(err));
    }
  }

  /** Page details for crawlers. Only what the API shows a visitor goes in, so members-only steps stay private. */
  private describe(g: LibraryGuide): void {
    const url = `${SITE_URL}/guides/${g.slug}`;
    const image = g.posterUrl ? mediaUrl(g.posterUrl) : undefined;
    const bits = [
      g.promptCount ? `${g.promptCount} prompt${g.promptCount === 1 ? '' : 's'}` : '',
      g.stepCount ? `${g.stepCount} step${g.stepCount === 1 ? '' : 's'}` : '',
      g.tools.length ? `using ${g.tools.join(', ')}` : '',
    ].filter(Boolean).join(', ');
    const description = (g.summary || `A free, step-by-step guide${bits ? `: ${bits}` : ''}.`).slice(0, 300);
    const free = g.access === 'free';
    const ld: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': free && g.steps?.length ? 'HowTo' : 'Article',
      [free && g.steps?.length ? 'name' : 'headline']: g.title,
      description,
      url,
      mainEntityOfPage: url,
      inLanguage: 'en',
      isAccessibleForFree: free,
      publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL + '/' },
      keywords: [...g.tools, ...(g.tags ?? [])].join(', ') || undefined,
    };
    if (image) ld['image'] = image;
    if (g.publishedAt) ld['datePublished'] = g.publishedAt;
    if (g.category) ld['about'] = g.category.name;
    if (free && g.steps?.length) {
      ld['tool'] = g.tools.map((t) => ({ '@type': 'HowToTool', name: t }));
      ld['step'] = g.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.title, text: s.body || s.title }));
    }
    if (!free) ld['hasPart'] = { '@type': 'WebPageElement', isAccessibleForFree: false, cssSelector: '.locked' };
    const crumbs = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Guides', item: SITE_URL + '/guides' },
        { '@type': 'ListItem', position: 2, name: g.title, item: url },
      ],
    };
    this.seo.set({ title: `${g.title} · copycat.video`, description, path: `/guides/${g.slug}`, image, type: 'article', jsonLd: [ld, crumbs] });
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
}

