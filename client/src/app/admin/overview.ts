import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminService, AdminStats } from './admin.service';
import { AuthService } from '../core/auth.service';
import { GuideListItem } from './admin.models';
import { errorMessage } from '../core/api-error';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-admin-overview',
  imports: [RouterLink, DatePipe, Icon],
  template: `
    <div class="page-head">
      <div>
        <h1 class="page-title">Welcome back{{ firstName() ? ', ' + firstName() : '' }}</h1>
        <p class="sub">Here's how copycat.video is doing today.</p>
      </div>
      <div class="actions">
        <a routerLink="/admin/members" class="btn btn-secondary"><app-icon name="users" [size]="16" />Members</a>
        <a routerLink="/admin/guides/new" class="btn btn-primary"><app-icon name="plus" [size]="16" />New guide</a>
      </div>
    </div>

    @if (error()) {
      <div class="alert alert-error" role="alert"><app-icon name="alert" />{{ error() }}</div>
    } @else if (stats(); as s) {
      <div class="stats">
        <div class="stat"><div class="k">Accounts</div><div class="v">{{ s.users }}</div><div class="d">{{ s.newThisWeek }} new this week</div></div>
        <div class="stat"><div class="k">Members with access</div><div class="v">{{ s.activeMembers }}</div><div class="d">Can open every guide</div></div>
        <div class="stat"><div class="k">Published guides</div><div class="v">{{ s.published }}</div><div class="d">{{ s.guides - s.published }} in drafts</div></div>
        <div class="stat"><div class="k">Admins</div><div class="v">{{ s.admins }}</div><div class="d">Can manage the site</div></div>
      </div>

      <div class="cols">
        <section class="table-card">
          <div class="tc-head">
            <h2>Recently edited guides</h2>
            <a routerLink="/admin/guides" class="link small">View all</a>
          </div>
          @if (recent().length) {
            <table class="table stack">
              <tbody>
                @for (g of recent(); track g.id) {
                  <tr>
                    <td><a [routerLink]="['/admin/guides', g.id]" class="strong">{{ g.title || 'Untitled guide' }}</a>
                      <div class="small muted">{{ g.category?.name || 'No category' }}</div></td>
                    <td>@if (g.status === 'published') { <span class="badge badge-ok">Published</span> } @else { <span class="badge">Draft</span> }</td>
                    <td class="num small muted">{{ g.updatedAt | date: 'd MMM' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          } @else {
            <div class="none">
              <p class="muted">No guides yet. Write the first one to fill the library.</p>
              <a routerLink="/admin/guides/new" class="btn btn-secondary btn-sm"><app-icon name="plus" [size]="14" />New guide</a>
            </div>
          }
        </section>

        <section class="card">
          <h2 class="h">Quick actions</h2>
          <div class="qa">
            <a routerLink="/admin/guides/new"><span class="ic"><app-icon name="plus" /></span><span><strong>Write a guide</strong><small>Add the thumbnail, prompts and steps</small></span></a>
            <a routerLink="/admin/categories"><span class="ic"><app-icon name="folder" /></span><span><strong>Sort categories</strong><small>Group guides by style</small></span></a>
            <a routerLink="/admin/members"><span class="ic"><app-icon name="users" /></span><span><strong>Give someone access</strong><small>Find a member and add days</small></span></a>
            <a routerLink="/guides"><span class="ic"><app-icon name="eye" /></span><span><strong>See the library</strong><small>As members see it</small></span></a>
          </div>
        </section>
      </div>
    } @else {
      <div class="stats">@for (n of [1, 2, 3, 4]; track n) { <div class="skel" style="height:112px"></div> }</div>
    }
  `,
  styles: `
    .cols{display:grid;gap:20px;margin-top:24px}
    @media (min-width:1000px){.cols{grid-template-columns:1.5fr 1fr}}
    .tc-head{display:flex;justify-content:space-between;align-items:center;padding:16px 16px 12px;border-bottom:1px solid var(--line)}
    h2{font-size:16px;font-weight:600}
    .h{margin-bottom:12px}
    .none{padding:32px 16px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px}
    .qa{display:flex;flex-direction:column;gap:4px}
    .qa a{display:flex;gap:12px;align-items:center;padding:10px;border-radius:10px}
    .qa a:hover{background:var(--hover)}
    .ic{width:36px;height:36px;border-radius:9px;background:var(--brand-50);color:var(--brand-tx);display:flex;align-items:center;justify-content:center;flex:none}
    .qa strong{display:block;font-size:14px}
    .qa small{display:block;font-size:13px;color:var(--text-3)}
  `,
})
export class AdminOverview implements OnInit {
  private admin = inject(AdminService);
  private auth = inject(AuthService);
  protected stats = signal<AdminStats | null>(null);
  protected recent = signal<GuideListItem[]>([]);
  protected error = signal('');
  protected firstName = () => this.auth.user()?.name.split(' ')[0] ?? '';

  async ngOnInit(): Promise<void> {
    try {
      const [stats, list] = await Promise.all([this.admin.stats(), this.admin.guides({})]);
      this.stats.set(stats);
      this.recent.set([...list.guides].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5));
    } catch (err) {
      this.error.set(errorMessage(err));
    }
  }
}
