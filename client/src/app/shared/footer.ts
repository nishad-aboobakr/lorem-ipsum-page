import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  template: `
    <footer>
      <div class="wrap-wide inner">© 2026 copycat.in · <a href="#" class="u">Refund policy</a></div>
    </footer>
  `,
  styles: `
    footer{border-top:1px solid var(--line)}
    .inner{padding:22px 16px 40px;color:var(--faint);font-size:13px}
    .u{text-decoration:underline}
  `,
})
export class Footer {}
