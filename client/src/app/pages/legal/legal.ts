import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { SITE_URL, SeoService } from '../../core/seo.service';

type Section = { h: string; p?: string[]; list?: string[] };
type Doc = { title: string; intro: string; sections: Section[] };

const OWNER = 'Nishad';
const PLACE = 'Kuttippuram, Kerala, India';
export const CONTACT_EMAIL = 'mail.nishadaboobaker@gmail.com';
const UPDATED = '26 December 2026';

const DOCS: Record<string, Doc> = {
  privacy: {
    title: 'Privacy policy',
    intro: `This page explains what copycat.video collects about you, why, and what you can do about it. copycat.video is run by ${OWNER}, based in ${PLACE}.`,
    sections: [
      {
        h: 'What we collect',
        list: [
          'Your name and email address, when you create an account.',
          'Your password, stored only as a secure one-way hash. We can never see it.',
          'Your membership details: the plan you bought and when your access starts and ends.',
          'Payment records: the amount, the status and the Razorpay order and payment IDs. We never see or store your card, UPI or bank details.',
          'The guides you save, and when you last signed in.',
        ],
      },
      {
        h: 'How we use it',
        list: [
          'To run your account and give you access to the guides you paid for.',
          'To send account emails, such as password reset links.',
          'If you choose to get emails from us, to send you new guides and other promotional emails about copycat.video. You can unsubscribe at any time.',
          'To answer you when you write to us.',
          'To keep the site safe and stop misuse.',
        ],
      },
      {
        h: 'Who we share it with',
        p: [
          'We share only what each service needs to do its job: Razorpay to take payments, Resend to send our emails, Google Analytics to count visits, and the companies that host our website and database. We do not sell your data, and we do not show ads.',
        ],
      },
      {
        h: 'Cookies and storage',
        p: [
          'We use Google Analytics to count visits and see which pages people use. It sets its own cookies and collects details such as your browser, device, rough location and the pages you open. We use no advertising cookies. To keep you signed in, we keep a sign-in token in your browser’s local storage, which is removed when you sign out. Razorpay may set its own cookies during checkout.',
        ],
      },
      {
        h: 'How long we keep it',
        p: [
          'We keep your account data while your account is open. We keep payment records for as long as Indian law requires.',
        ],
      },
      {
        h: 'Your choices',
        p: [
          `You can ask us for a copy of your data, ask us to correct it, or ask us to delete your account. Email ${CONTACT_EMAIL} from the address on your account.`,
        ],
      },
      {
        h: 'Age',
        p: ['copycat.video is for people aged 18 and over. We do not knowingly collect data from anyone younger.'],
      },
      {
        h: 'Changes',
        p: ['If we change this policy, we will update this page and the date at the top.'],
      },
    ],
  },
  terms: {
    title: 'Terms of service',
    intro: `These terms apply when you use copycat.video, which is run by ${OWNER}, based in ${PLACE}. By creating an account or paying, you agree to them.`,
    sections: [
      {
        h: 'What copycat.video is',
        p: ['copycat.video publishes step-by-step guides to AI-edited reels, with the prompts, tools and steps used to make them.'],
      },
      {
        h: 'Who can use it',
        p: ['You must be 18 or over to create an account or buy a membership.'],
      },
      {
        h: 'Your account',
        list: [
          'Give your real name and an email address you use.',
          'Keep your password private. You are responsible for what happens on your account.',
          'An account is for one person. Do not share your sign-in with others.',
        ],
      },
      {
        h: 'Membership and payment',
        list: [
          'A membership is a one-time payment that gives you access for the number of days shown on the plan before you pay.',
          'Memberships do not renew by themselves. Paying again adds time on top of what you have left.',
          'Payments are handled by Razorpay. Prices are shown on the Join page before you pay.',
          'Access is digital and starts as soon as your payment is confirmed. Nothing is shipped.',
          'All payments are final, as set out in our refund policy.',
        ],
      },
      {
        h: 'Emails from us',
        list: [
          'We send account emails, such as confirmation and password reset links, to the address on your account.',
          'If you tick the box at sign-up or turn on emails on your account page, we may use your email address to send you new guides and other promotional emails about copycat.video.',
          'Every promotional email has an unsubscribe link. You can also turn these emails off on your account page at any time.',
        ],
      },
      {
        h: 'Using the guides',
        list: [
          'You can use the prompts and techniques in the guides to make your own videos.',
          'You may not copy, resell, republish or share the guides, prompts or downloads themselves, in full or in part.',
          'You may not scrape the site, get around access controls, or try to break its security.',
        ],
      },
      {
        h: 'Third-party AI tools',
        p: [
          'The guides use AI tools made by other companies. Those tools have their own terms and prices, and they can change. Results depend on the tool and your inputs, so we cannot promise you will get the same result as in a guide.',
        ],
      },
      {
        h: 'Changes to the service',
        p: [
          'We may add, change or remove guides and features. We may suspend or close an account that breaks these terms, without a refund.',
        ],
      },
      {
        h: 'Liability',
        p: [
          'copycat.video is provided as it is. As far as the law allows, our total liability to you is limited to the amount you paid us in the 12 months before the claim.',
        ],
      },
      {
        h: 'Governing law',
        p: ['These terms are governed by the laws of India. Any dispute will be handled by the courts of Kerala.'],
      },
      {
        h: 'Changes to these terms',
        p: ['If we change these terms, we will update this page and the date at the top.'],
      },
    ],
  },
  refunds: {
    title: 'Refund policy',
    intro: 'Please read this before you pay.',
    sections: [
      {
        h: 'All payments are final',
        p: [
          'Every guide, prompt and step becomes visible as soon as your payment goes through. Because of that, we do not offer refunds or cancellations once you have paid, including for any unused time.',
        ],
      },
      {
        h: 'No automatic renewals',
        p: ['Memberships do not renew by themselves, so there is nothing to cancel. Your access simply ends on its end date.'],
      },
      {
        h: 'Payment problems',
        p: [
          `If money left your account but your membership did not start, or you were charged twice for the same purchase, email ${CONTACT_EMAIL} with your Razorpay payment ID. We will either start your membership or return the extra charge to the original payment method. Banks usually take 5 to 7 working days to show a returned amount.`,
        ],
      },
    ],
  },
};

@Component({
  selector: 'app-legal',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <div class="container-sm page">
      <div class="page-head">
        <div>
          <h1 class="page-title">{{ doc.title }}</h1>
          <p class="sub">Last updated {{ updated }}</p>
        </div>
      </div>
      <p class="lead intro">{{ doc.intro }}</p>
      @for (s of doc.sections; track s.h) {
        <section>
          <h2>{{ s.h }}</h2>
          @for (p of s.p ?? []; track $index) { <p>{{ p }}</p> }
          @if (s.list) {
            <ul>@for (li of s.list; track $index) { <li>{{ li }}</li> }</ul>
          }
        </section>
      }
      <section class="contact">
        <h2>Contact</h2>
        <p>Questions about this page? Email <a [href]="'mailto:' + email">{{ email }}</a>.</p>
      </section>
      <nav class="more" aria-label="Other policies">
        <a routerLink="/privacy" routerLinkActive="on" ariaCurrentWhenActive="page">Privacy policy</a>
        <a routerLink="/terms" routerLinkActive="on" ariaCurrentWhenActive="page">Terms of service</a>
        <a routerLink="/refunds" routerLinkActive="on" ariaCurrentWhenActive="page">Refund policy</a>
      </nav>
    </div>
  `,
  styles: `
    .intro{margin-bottom:28px}
    section{margin-bottom:28px}
    h2{font-size:18px;font-weight:600;margin-bottom:10px}
    p{color:var(--text-2);line-height:1.7;overflow-wrap:anywhere}
    p+p{margin-top:10px}
    ul{margin:0;padding-left:20px;color:var(--text-2);line-height:1.7;overflow-wrap:anywhere}
    li+li{margin-top:6px}
    .contact a{color:var(--brand);font-weight:600}
    .more{display:flex;flex-wrap:wrap;gap:8px 20px;padding-top:20px;border-top:1px solid var(--line);font-size:14px}
    .more a{color:var(--text-3)}
    .more a:hover,.more a.on{color:var(--fg)}
    .more a.on{font-weight:600}
    @media (max-width:640px){h2{font-size:17px}.intro{font-size:16px}}
  `,
})
export class Legal {
  private key = ((doc: string) => (doc in DOCS ? doc : 'privacy'))(inject(ActivatedRoute).snapshot.data['doc'] as string);
  protected doc = DOCS[this.key];
  protected email = CONTACT_EMAIL;
  protected updated = UPDATED;

  constructor() {
    const path = this.key === 'refunds' ? '/refunds' : `/${this.key}`;
    inject(SeoService).set({
      title: `${this.doc.title} · copycat.video`,
      description: this.doc.intro.slice(0, 300),
      path,
      jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: this.doc.title, url: SITE_URL + path },
    });
  }
}
