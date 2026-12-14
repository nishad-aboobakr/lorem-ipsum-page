import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LibraryService } from '../../core/library.service';
import { LibraryGuide } from '../../core/models';
import { errorMessage } from '../../core/api-error';
import { GuideCard } from '../../shared/guide-card';

@Component({
  selector: 'app-saved',
  imports: [RouterLink, GuideCard],
  template: `
    <main class="wrap" style="padding:28px 0 72px">
      <h1>Saved guides</h1>
      @if (error()) {
        <p class="msg err">{{ error() }}</p>
      } @else if (loading()) {
        <p class="sub">Loading…</p>
      } @else if (guides().length) {
        <section class="grid">
          @for (g of guides(); track g.id) { <app-guide-card [guide]="g" /> }
        </section>
      } @else {
        <p class="sub">Nothing saved yet. Open a guide and tap Save to keep it here. <a routerLink="/guides">Browse guides</a></p>
      }
    </main>
  `,
  styles: `
    h1{margin:0 0 20px;font-size:clamp(32px,6vw,44px);letter-spacing:-.04em;font-weight:900}
    .grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
    @media (min-width:600px){.grid{grid-template-columns:repeat(3,1fr);gap:16px}}
  `,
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
