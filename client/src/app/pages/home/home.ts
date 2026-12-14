import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth.service';
import { AuthDialogService } from '../../core/auth-dialog.service';
import { PLACEHOLDER_GUIDES } from './guides.data';

@Component({
  selector: 'app-home',
  template: `
    <main class="wrap" style="padding-top:28px">
      <section class="intro">
        <h1>Free guides</h1>
        <p>Saw a reel you liked? Find it below, tap it and see exactly how it was made. Many guides include the starting clip and the final version so you can follow along.</p>
        <small>New guides added every week.</small>
      </section>

      <section class="grid">
        @for (g of guides; track g.tag) {
          <a href="#" class="reel" (click)="$event.preventDefault()"
            [style.background]="'linear-gradient(160deg,' + g.colors[0] + ',' + g.colors[1] + ')'">
            <span class="tag">{{ g.tag }}</span>
            <span class="big">{{ g.title[0] }}<br />{{ g.title[1] }}</span>
            <span class="cap">{{ g.caption }}</span>
          </a>
        }
      </section>

      <section class="join">
        <h2>Want every guide in one place?</h2>
        <p>Join copycat.in to unlock the full library, plus our editing checklist and ready-to-use templates for your next reel.</p>
        <button type="button" class="cta" (click)="join()">Join copycat.in · ₹[price] →</button>
        <small>Price to be confirmed</small>
      </section>
    </main>
  `,
  styles: `
    .intro h1{margin:0 0 14px;font-size:clamp(40px,8vw,56px);line-height:1.02;letter-spacing:-.05em;font-weight:900}
    .intro p{margin:0 0 10px;color:var(--muted);font-size:17px;max-width:700px}
    .intro small{display:block;color:var(--faint);font-size:14px;margin-bottom:32px}
    .grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
    @media (min-width:600px){.grid{grid-template-columns:repeat(3,1fr);gap:16px}}
    .reel{position:relative;aspect-ratio:9/16;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:16px;color:#fff;transition:transform .2s}
    .reel:hover{transform:translateY(-3px)}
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
export class Home {
  protected guides = PLACEHOLDER_GUIDES;
  private auth = inject(AuthService);
  private dialog = inject(AuthDialogService);

  join(): void {
    if (!this.auth.isSignedIn()) this.dialog.open('signup');
  }
}
