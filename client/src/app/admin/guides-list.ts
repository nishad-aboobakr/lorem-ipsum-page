import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Icon } from '../shared/icon';
import { AdminService } from './admin.service';
import { Category, GuideListItem, GuideStatus } from './admin.models';
import { errorMessage } from '../core/api-error';

@Component({
  selector: 'app-admin-guides',
  imports: [RouterLink, FormsModule, DatePipe, Icon],
  template: `
    <div class="page-head">
      <div>
        <h1 class="page-title">Guides</h1>
        <p class="sub">Write, edit and publish the guides members see.</p>
      </div>
      <a routerLink="/admin/guides/new" class="btn btn-primary"><app-icon name="plus" [size]="16" />New guide</a>
    </div>

    <div class="toolbar">
      <div class="seg" role="tablist">
        @for (t of tabs; track t.value) {
          <button type="button" role="tab" [class.on]="status() === t.value" (click)="setStatus(t.value)">{{ t.label }}</button>
        }
      </div>
      <select class="input sel" [ngModel]="category()" (ngModelChange)="setCategory($event)" aria-label="Category">
        <option value="">All categories</option>
        @for (c of categories(); track c.id) { <option [value]="c.id">{{ c.name }}</option> }
      </select>
      <div class="search">
        <app-icon name="search" [size]="16" />
        <input class="input" type="search" placeholder="Search titles" [ngModel]="q()" (ngModelChange)="search($event)" aria-label="Search titles" />
      </div>
    </div>

    @if (error()) {
      <div class="alert alert-error" role="alert"><app-icon name="alert" />{{ error() }}</div>
    } @else if (loading() && !guides().length) {
      <div class="table-card">@for (n of [1, 2, 3]; track n) { <div class="skel row-sk"></div> }</div>
    } @else if (!guides().length) {
      <div class="empty">
        <div class="ic"><app-icon name="film" [size]="22" /></div>
        @if (filtered()) {
          <h3>No guides match</h3>
          <p>Try another search or filter.</p>
        } @else {
          <h3>No guides yet</h3>
          <p>Write your first guide: add a thumbnail, the prompts and the steps, then publish it.</p>
          <a routerLink="/admin/guides/new" class="btn btn-primary"><app-icon name="plus" [size]="16" />New guide</a>
        }
      </div>
    } @else {
      <div class="table-card">
        <div class="table-scroll">
          <table class="table stack">
            <thead>
              <tr><th>Guide</th><th>Status</th><th>Access</th><th>Content</th><th class="num">Last edited</th><th></th></tr>
            </thead>
            <tbody>
              @for (g of guides(); track g.id) {
                <tr class="click" (click)="open(g.id)">
                  <td>
                    <a [routerLink]="['/admin/guides', g.id]" class="strong" (click)="$event.stopPropagation()">{{ g.title || 'Untitled guide' }}</a>
                    <div class="small muted">{{ g.category?.name || 'No category' }}</div>
                  </td>
                  <td>
                    @if (g.status === 'published') { <span class="badge badge-ok">Published</span> } @else { <span class="badge">Draft</span> }
                  </td>
                  <td>@if (g.access === 'free') { <span class="badge badge-info plain">Free</span> } @else { <span class="badge plain">Members</span> }</td>
                  <td class="small">
                    {{ g.promptCount }} prompts · {{ g.stepCount }} steps
                    @if (!g.hasThumbnail) { <div class="warn"><app-icon name="image" [size]="13" />No thumbnail</div> }
                  </td>
                  <td class="num small muted" data-label="Edited">{{ g.updatedAt | date: 'd MMM y' }}</td>
                  <td class="go"><app-icon name="chevron-right" [size]="16" /></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="table-foot">Showing {{ guides().length }} of {{ total() }} {{ total() === 1 ? 'guide' : 'guides' }}</div>
      </div>
    }
  `,
  styles: `
    .sel{width:auto;min-width:180px}
    .row-sk{height:56px;margin:12px 16px;border-radius:8px}
    .click{cursor:pointer}
    .warn{display:flex;align-items:center;gap:4px;color:var(--warn);font-size:12px;margin-top:2px}
    .go{color:var(--text-3);width:32px}
  `,
})
export class AdminGuides implements OnInit {
  private admin = inject(AdminService);
  private router = inject(Router);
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

  protected filtered = () => Boolean(this.status() || this.category() || this.q().trim());

  open(id: string): void {
    void this.router.navigate(['/admin/guides', id]);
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
