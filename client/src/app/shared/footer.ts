import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Logo } from './logo';
import { INSTAGRAM_URL } from '../core/config';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, Logo],
  template: `
    <footer>
      <div class="container top">
        <div class="brand">
          <app-logo />
          <p>Free AI tools and builds for Malayalam creators and developers, one a day.</p>
        </div>
        <nav aria-label="Footer">
          <h4>Explore</h4>
          <a routerLink="/guides">All guides</a>
          <a [href]="instagram" target="_blank" rel="noopener noreferrer">Instagram</a>
          <a routerLink="/saved">Saved guides</a>
        </nav>
        <nav aria-label="Policies">
          <h4>Help</h4>
          <a routerLink="/" fragment="faq">Questions</a>
          <a routerLink="/privacy">Privacy policy</a>
          <a routerLink="/terms">Terms of service</a>
        </nav>
      </div>
      <div class="container bottom">© 2026 copycat.video. All rights reserved.</div>
    </footer>
  `,
  styles: `
    footer{border-top:1px solid var(--line);background:var(--soft)}
    .top{display:grid;grid-template-columns:2fr 1fr 1fr;gap:32px;padding-top:48px;padding-bottom:32px}
    .brand p{color:var(--text-3);font-size:14px;max-width:320px;margin-top:12px}
    nav{display:flex;flex-direction:column;gap:10px}
    h4{font-size:13px;font-weight:600;color:var(--fg);margin-bottom:4px}
    nav a{font-size:14px;color:var(--text-3)}
    nav a:hover{color:var(--fg)}
    .bottom{border-top:1px solid var(--line);padding-top:20px;padding-bottom:28px;font-size:13px;color:var(--text-3)}
    @media (max-width:640px){.top{grid-template-columns:1fr 1fr}.brand{grid-column:1/-1}}
  `,
})
export class Footer {
  protected instagram = INSTAGRAM_URL;
}
