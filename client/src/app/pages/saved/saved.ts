import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LibraryService } from '../../core/library.service';
import { LibraryGuide } from '../../core/models';
import { errorMessage } from '../../core/api-error';
import { GuideCard } from '../../shared/guide-card';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-saved',
  imports: [RouterLink, GuideCard, Icon],
  template: `
    <div class="container page">
      <div class="page-head">
        <div>
          <h1 class="page-title">Saved guides</h1>
          <p class="sub">Guides you've saved to come back to.</p>
        </div>
        <a routerLink="/guides" class="btn btn-secondary">Browse guides</a>
      </div>
      @if (error()) {
        <div class="alert alert-error" role="alert"><app-icon name="alert" />{{ error() }}</div>
      } @else if (loading()) {
        <section class="grid-reels">@for (n of [1, 2, 3, 4]; track n) { <div class="skel sk"></div> }</section>
      } @else if (guides().length) {
        <section class="grid-reels">
          @for (g of guides(); track g.id) { <app-guide-card [guide]="g" /> }
        </section>
      } @else {
        <div class="empty">
          <div class="ic"><app-icon name="bookmark" [size]="22" /></div>
          <h3>No saved guides yet</h3>
          <p>Open any guide and tap Save guide to keep it here.</p>
          <a routerLink="/guides" class="btn btn-primary">Browse guides</a>
        </div>
      }
    </div>
  `,
  styles: `.sk{aspect-ratio:9/16;border-radius:16px}`,
})
export class Saved implements OnInit {
  private library = inject(LibraryService);
  protected guides = signal<LibraryGuide[]>([]);
  protected loading = signal(true);
  protected error = signal('');

  async ngOnInit(): Promise<void> {
    try {
      this.guides.set(await this.library.saved());
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }
}
