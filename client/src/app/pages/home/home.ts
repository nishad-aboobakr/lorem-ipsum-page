import { Component, OnInit, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { LibraryService } from '../../core/library.service';
import { LibraryCategory, LibraryGuide } from '../../core/models';
import { errorMessage } from '../../core/api-error';
import { GuideCard } from '../../shared/guide-card';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from '../../core/config';
import { Icon } from '../../shared/icon';
import { SITE_NAME, SITE_URL, SeoService } from '../../core/seo.service';

@Component({
  selector: 'app-home',
  imports: [FormsModule, GuideCard, Icon],
  template: `
    <section class="band">
      <div class="container">
        <span class="eyebrow">Library</span>
        <h1 class="page-title">Free AI guides</h1>
        <p class="lead">One tool, build or offer a day. Open any guide to see what is free, what you need and every step.</p>
        <div class="search big">
          <app-icon name="search" />
          <input class="input" type="search" placeholder="Try voice, Claude, video or students" [ngModel]="q()" (ngModelChange)="search($event)" aria-label="Search guides" />
        </div>
      </div>
    </section>

    <div class="container page body">
      @if (categories().length) {
        <div class="chips cats" role="list" aria-label="Topics">
          <button type="button" class="chip" [class.on]="!category()" (click)="setCategory('')">All guides</button>
          @for (c of categories(); track c.slug) {
            <button type="button" class="chip" [class.on]="category() === c.slug" (click)="setCategory(c.slug)">{{ c.name }} <small>{{ c.guideCount }}</small></button>
          }
        </div>
      }

      @if (error()) {
        <div class="alert alert-error" role="alert"><app-icon name="alert" />{{ error() }}</div>
      } @else if (guides().length) {
        <p class="count">{{ total() }} {{ total() === 1 ? 'guide' : 'guides' }}{{ filtered() ? ' found' : ' · newest first · all free' }}</p>
        <section class="grid-reels">
          @for (g of guides(); track g.id) { <app-guide-card [guide]="g" /> }
        </section>
        @if (guides().length < total()) {
          <div class="more"><button type="button" class="btn btn-secondary" [disabled]="loading()" (click)="loadMore()">{{ loading() ? 'Loading…' : 'Load more guides' }}</button></div>
        }
      } @else if (loading()) {
        <section class="grid-reels">
          @for (n of [1, 2, 3, 4, 5, 6, 7, 8]; track n) { <div class="skel reel-skel"></div> }
        </section>
      } @else if (filtered()) {
        <div class="empty">
          <div class="ic"><app-icon name="search" [size]="22" /></div>
          <h3>No guides match your search</h3>
          <p>Try another word, or look through all the guides.</p>
          <button type="button" class="btn btn-secondary" (click)="clear()">Clear search</button>
        </div>
      } @else {
        <div class="empty">
          <div class="ic"><app-icon name="clock" [size]="22" /></div>
          <h3>The first guides are on their way</h3>
          <p>Follow {{ handle }} on Instagram to see each one as it comes out.</p>
        </div>
      }

      <section class="follow">
        <div>
          <h2>A new free tool every day</h2>
          <p>Watch the reel on Instagram, then come back here for the steps.</p>
        </div>
        <a [href]="instagram" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-lg">Follow {{ handle }}</a>
      </section>
    </div>
  `,
  styles: `
    .band{background:var(--soft);border-bottom:1px solid var(--line);padding:48px 0 36px}
    .eyebrow{display:block;margin-bottom:8px}
    .lead{margin:10px 0 24px;max-width:620px}
    .big{max-width:560px}
    .big input{height:48px;font-size:16px;border-radius:12px}
    .body{padding-top:28px}
    .cats{margin-bottom:24px;flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}
    .cats::-webkit-scrollbar{display:none}
    @media (max-width:640px){.cats{margin-left:-16px;margin-right:-16px;padding-left:16px;padding-right:16px;scroll-padding-left:16px}}
    .count{font-size:14px;color:var(--text-3);margin-bottom:16px}
    .more{text-align:center;margin-top:32px}
    .reel-skel{aspect-ratio:4/5;border-radius:16px}
    .follow{margin-top:56px;padding:28px 32px;border-radius:20px;background:#101828;color:#fff;display:flex;gap:20px;align-items:center;justify-content:space-between;flex-wrap:wrap}
    .follow h2{font-size:24px;font-weight:700;margin-bottom:6px}
    .follow p{color:#d0d5dd;max-width:560px}
  `,
})
export class Home implements OnInit {
  protected auth = inject(AuthService);
  private library = inject(LibraryService);
  private route = inject(ActivatedRoute);

  protected instagram = INSTAGRAM_URL;
  protected handle = INSTAGRAM_HANDLE;
  protected guides = signal<LibraryGuide[]>([]);
  protected categories = signal<LibraryCategory[]>([]);
  protected total = signal(0);
  protected page = signal(1);
  protected category = signal('');
  protected q = signal('');
  protected loading = signal(true);
  protected error = signal('');
  private timer: ReturnType<typeof setTimeout> | undefined;
  private ready = false;

  private seo = inject(SeoService);

  constructor() {
    this.describe([]);
    // Sign in or out changes which guides are locked, so reload the list.
    effect(() => {
      this.auth.user()?.id;
      untracked(() => { if (this.ready) void this.load(); });
    });
  }

  /** Page details for crawlers, with the guides listed when they've loaded. */
  private describe(guides: LibraryGuide[]): void {
    this.seo.set({
      title: 'Free AI guides · copycat.video',
      description: 'Every copycat.video guide, all free: practical AI tools, Claude skills and automations, with what is free, what you need and each setup step.',
      path: '/guides',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Free AI guides',
        url: SITE_URL + '/guides',
        isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: SITE_URL + '/' },
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: guides.map((g, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/guides/${g.slug}`, name: g.title })),
        },
      },
    });
  }

  protected filtered = () => Boolean(this.category() || this.q().trim());
  protected showFilters = () => this.filtered() || this.total() > 0;

  async ngOnInit(): Promise<void> {
    // Wait for the sign-in check so saved and locked badges are right.
    await this.auth.load();
    const topic = this.route.snapshot.queryParamMap.get('topic');
    if (topic) this.category.set(topic.toLowerCase());
    this.library.categories().then((c) => this.categories.set(c), () => undefined);
    await this.load();
    this.ready = true;
  }

  setCategory(slug: string): void {
    this.category.set(slug);
    void this.load();
  }

  search(value: string): void {
    this.q.set(value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.load(), 250);
  }

  clear(): void {
    this.q.set('');
    this.category.set('');
    void this.load();
  }

  loadMore(): Promise<void> {
    return this.load(this.page() + 1);
  }

  private async load(page = 1): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const res = await this.library.guides({ category: this.category(), q: this.q().trim(), page });
      this.guides.set(page === 1 ? res.guides : [...this.guides(), ...res.guides]);
      this.total.set(res.total);
      this.page.set(page);
      if (page === 1 && !this.filtered()) this.describe(res.guides);
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }
}
