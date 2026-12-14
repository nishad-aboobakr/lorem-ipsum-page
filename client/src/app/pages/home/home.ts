import { Component, OnInit, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { AuthDialogService } from '../../core/auth-dialog.service';
import { LibraryService } from '../../core/library.service';
import { LibraryCategory, LibraryGuide } from '../../core/models';
import { errorMessage } from '../../core/api-error';
import { GuideCard } from '../../shared/guide-card';
import { PLACEHOLDER_GUIDES } from './guides.data';

@Component({
  selector: 'app-home',
  imports: [FormsModule, GuideCard],
  template: `
    <main class="wrap" style="padding-top:28px">
      <section class="intro">
        <h1>Reel guides</h1>
        <p>Saw a reel you liked? Find it below, tap it and see exactly how it was made: the video, the prompts and every step.</p>
        <small>New guides added every week.</small>
      </section>

      @if (showFilters()) {
        <div class="filters">
          <input type="search" placeholder="Search by title or tool" [ngModel]="q()" (ngModelChange)="search($event)" aria-label="Search guides" />
          <div class="chips" role="list">
            <button type="button" [class.on]="!category()" (click)="setCategory('')">All</button>
            @for (c of categories(); track c.slug) {
              <button type="button" [class.on]="category() === c.slug" (click)="setCategory(c.slug)">{{ c.name }}</button>
            }
          </div>
        </div>
      }

      @if (error()) {
        <p class="msg err">{{ error() }}</p>
      } @else if (guides().length) {
        <section class="grid">
          @for (g of guides(); track g.id) {
            <app-guide-card [guide]="g" />
          }
        </section>
        @if (guides().length < total()) {
          <div class="more"><button type="button" class="btn-ghost" [disabled]="loading()" (click)="loadMore()">{{ loading() ? 'Loading…' : 'Show more' }}</button></div>
        }
      } @else if (loading()) {
        <p class="sub">Loading guides…</p>
      } @else if (filtered()) {
        <p class="sub">No guides match that yet.</p>
      } @else {
        <!-- Nothing published yet: show the sample covers so the page isn't empty. -->
        <section class="grid">
          @for (g of samples; track g.tag) {
            <div class="reel sample" [style.background]="'linear-gradient(160deg,' + g.colors[0] + ',' + g.colors[1] + ')'">
              <span class="tag">Coming soon</span>
              <span class="big">{{ g.title[0] }}<br />{{ g.title[1] }}</span>
              <span class="cap">{{ g.caption }}</span>
            </div>
          }
        </section>
      }

      @if (!auth.user()?.access?.active) {
        <section class="join">
          <h2>Want every guide in one place?</h2>
          <p>Join copycat.in to unlock the full library, plus our editing checklist and ready-to-use templates for your next reel.</p>
          <button type="button" class="cta" (click)="join()">Join copycat.in · ₹[price] →</button>
          <small>Price to be confirmed</small>
        </section>
      } @else {
        <div style="height:64px"></div>
      }
    </main>
  `,
  styles: `
    .intro h1{margin:0 0 14px;font-size:clamp(40px,8vw,56px);line-height:1.02;letter-spacing:-.05em;font-weight:900}
    .intro p{margin:0 0 10px;color:var(--muted);font-size:17px;max-width:700px}
    .intro small{display:block;color:var(--faint);font-size:14px;margin-bottom:24px}
    .filters{display:flex;flex-direction:column;gap:12px;margin-bottom:20px}
    .filters input{border:1px solid var(--line);border-radius:12px;padding:11px 14px;font:inherit}
    .chips{display:flex;gap:8px;overflow-x:auto;padding-bottom:2px}
    .chips button{white-space:nowrap;border:1px solid var(--line);background:#fff;border-radius:999px;padding:6px 14px;font-weight:600;font-size:14px;color:var(--muted)}
    .chips button.on{background:var(--fg);border-color:var(--fg);color:#fff}
    .grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
    @media (min-width:600px){.grid{grid-template-columns:repeat(3,1fr);gap:16px}}
    .more{text-align:center;margin-top:20px}
    .reel{position:relative;aspect-ratio:9/16;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:16px;color:#fff}
    .sample{opacity:.85}
    .tag{align-self:flex-start;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:3px 10px;font-size:11px;font-weight:600;letter-spacing:.02em}
    .big{font-size:clamp(20px,3.4vw,28px);font-weight:900;line-height:1.02;letter-spacing:-.04em;text-transform:uppercase}
    .cap{font-size:13px;font-weight:500;line-height:1.35;opacity:.92}
    .join{margin:56px 0 64px;padding:36px 24px;border:1px solid var(--line);border-radius:20px;text-align:center;background:var(--soft)}
    .join h2{margin:0 0 12px;font-size:clamp(24px,4.4vw,32px);line-height:1.12;letter-spacing:-.04em;font-weight:900}
    .join p{margin:0 auto 24px;max-width:520px;color:var(--muted)}
    .cta{display:inline-block;padding:14px 26px;border-radius:12px;background:var(--red);color:#fff;font-weight:700;border:0}
    .join small{display:block;margin-top:14px;color:var(--faint);font-size:13px}
  `,
})
export class Home implements OnInit {
  protected auth = inject(AuthService);
  private dialog = inject(AuthDialogService);
  private library = inject(LibraryService);

  protected samples = PLACEHOLDER_GUIDES;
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

  constructor() {
    // Sign in or out changes which guides are locked, so reload the list.
    effect(() => {
      this.auth.user()?.id;
      untracked(() => { if (this.ready) void this.load(); });
    });
  }

  protected filtered = () => Boolean(this.category() || this.q().trim());
  protected showFilters = () => this.filtered() || this.total() > 0;

  async ngOnInit(): Promise<void> {
    // Wait for the sign-in check so saved and locked badges are right.
    await this.auth.load();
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
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  join(): void {
    if (!this.auth.isSignedIn()) this.dialog.open('signup');
    else alert('Membership opens soon. Payments are the next part we build.');
  }
}
