import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminService } from './admin.service';
import { Category, GuideListItem, GuideStatus } from './admin.models';
import { errorMessage } from '../core/api-error';

@Component({
  selector: 'app-admin-guides',
  imports: [RouterLink, FormsModule, DatePipe],
  template: `
    <div class="head">
      <div>
        <h1 class="page-title">Guides</h1>
        <p class="sub">{{ total() }} {{ total() === 1 ? 'guide' : 'guides' }}</p>
      </div>
      <a routerLink="/admin/guides/new" class="btn-red">New guide</a>
    </div>

    <div class="filters">
      <div class="tabs" role="tablist">
        @for (t of tabs; track t.value) {
          <button type="button" [class.on]="status() === t.value" (click)="setStatus(t.value)">{{ t.label }}</button>
        }
      </div>
      <select [ngModel]="category()" (ngModelChange)="setCategory($event)" aria-label="Category">
        <option value="">All categories</option>
        @for (c of categories(); track c.id) {
          <option [value]="c.id">{{ c.name }}</option>
        }
      </select>
      <input type="search" placeholder="Search titles" [ngModel]="q()" (ngModelChange)="search($event)" aria-label="Search titles" />
    </div>

    @if (error()) {
      <p class="msg err">{{ error() }}</p>
    } @else if (loading() && !guides().length) {
      <p class="sub">Loading…</p>
    } @else if (!guides().length) {
      <div class="card empty">
        <p>No guides here yet.</p>
        <a routerLink="/admin/guides/new" class="btn-ghost">Write the first one</a>
      </div>
    } @else {
      <ul class="rows">
        @for (g of guides(); track g.id) {
          <li>
            <a [routerLink]="['/admin/guides', g.id]" class="row">
              <span class="title">{{ g.title }}</span>
              <span class="meta">
                {{ g.category?.name || 'No category' }} · {{ g.stepCount }} steps · {{ g.promptCount }} prompts
                @if (!g.hasThumbnail) { · <em>no thumbnail yet</em> }
              </span>
              <span class="side">
                <span class="badge" [class.live]="g.status === 'published'">{{ g.status === 'published' ? 'Published' : 'Draft' }}</span>
                <span class="badge free" [hidden]="g.access !== 'free'">Free</span>
                <small>Edited {{ g.updatedAt | date: 'd MMM' }}</small>
              </span>
            </a>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    .head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
    .filters{display:flex;flex-wrap:wrap;gap:10px;margin:8px 0 18px}
    .tabs{display:flex;background:#f4f4f5;border-radius:10px;padding:4px}
    .tabs button{border:0;background:none;border-radius:8px;padding:6px 12px;font-weight:600;color:var(--faint)}
    .tabs button.on{background:#fff;color:var(--fg);box-shadow:0 1px 3px rgba(0,0,0,.1)}
    select,input[type=search]{border:1px solid var(--line);border-radius:10px;padding:8px 10px;font:inherit;background:#fff}
    input[type=search]{flex:1;min-width:160px}
    .rows{list-style:none;margin:0;padding:0;border:1px solid var(--line);border-radius:14px;overflow:hidden}
    .rows li+li{border-top:1px solid var(--line)}
    .row{display:grid;grid-template-columns:1fr auto;gap:2px 12px;padding:14px 16px}
    .row:hover{background:var(--soft)}
    .title{font-weight:700}
    .meta{grid-column:1;color:var(--faint);font-size:13px}
    .meta em{color:var(--red);font-style:normal}
    .side{grid-column:2;grid-row:1/3;display:flex;flex-direction:column;align-items:flex-end;gap:4px}
    .side small{color:var(--faint);font-size:12px}
    .badge{font-size:12px;font-weight:700;border-radius:999px;padding:2px 9px;background:#f4f4f5;color:var(--muted)}
    .badge.live{background:#dcfce7;color:#166534}
    .badge.free{background:#e0f2fe;color:#075985}
    .empty{text-align:center}
    .empty p{margin:0 0 12px;color:var(--faint)}
  `,
})
export class AdminGuides implements OnInit {
  private admin = inject(AdminService);
  protected tabs: { label: string; value: GuideStatus | '' }[] = [
    { label: 'All', value: '' },
    { label: 'Drafts', value: 'draft' },
    { label: 'Published', value: 'published' },
  ];
  protected status = signal<GuideStatus | ''>('');
  protected category = signal('');
  protected q = signal('');
  protected guides = signal<GuideListItem[]>([]);
  protected categories = signal<Category[]>([]);
  protected total = signal(0);
  protected loading = signal(false);
  protected error = signal('');
  private timer: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.admin.categories().then((c) => this.categories.set(c), () => undefined);
    void this.load();
  }

  setStatus(value: GuideStatus | ''): void {
    this.status.set(value);
    void this.load();
  }

  setCategory(value: string): void {
    this.category.set(value);
    void this.load();
  }

  search(value: string): void {
    this.q.set(value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.load(), 250);
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const res = await this.admin.guides({ status: this.status(), category: this.category(), q: this.q().trim() });
      this.guides.set(res.guides);
      this.total.set(res.total);
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }
}
