import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

export const SITE_URL = 'https://copycat.video';
export const SITE_NAME = 'copycat.video';
const DEFAULT_IMAGE = `${SITE_URL}/og-image.jpg`;

export interface PageSeo {
  title: string;
  description: string;
  /** The page's path, such as /guides/neon-portrait. */
  path: string;
  image?: string;
  type?: 'website' | 'article';
  /** Keeps search engines and AI tools from listing the page (sign-in, account, admin). */
  noindex?: boolean;
  /** schema.org data that tells search engines and AI tools what the page is. */
  jsonLd?: object | object[];
}

/**
 * Sets the title, description, link preview tags, canonical link and structured data
 * for a page. It runs while pages are prerendered too, so crawlers that don't run
 * JavaScript still read the right details.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private meta = inject(Meta);
  private title = inject(Title);
  private doc = inject(DOCUMENT);

  set(p: PageSeo): void {
    const url = SITE_URL + p.path;
    const image = p.image || DEFAULT_IMAGE;
    this.title.setTitle(p.title);
    this.name('description', p.description);
    this.name('robots', p.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
    this.prop('og:title', p.title);
    this.prop('og:description', p.description);
    this.prop('og:url', url);
    this.prop('og:type', p.type ?? 'website');
    this.prop('og:image', image);
    this.prop('og:image:secure_url', image);
    this.name('twitter:title', p.title);
    this.name('twitter:description', p.description);
    this.name('twitter:image', image);
    if (image !== DEFAULT_IMAGE) {
      // The size and type tags in index.html describe the default picture only.
      for (const tag of ['og:image:width', 'og:image:height', 'og:image:type']) this.meta.removeTag(`property="${tag}"`);
    }
    this.canonical(url);
    this.ld(p.jsonLd);
  }

  private name(name: string, content: string): void {
    this.meta.updateTag({ name, content });
  }

  private prop(property: string, content: string): void {
    this.meta.updateTag({ property, content });
  }

  private canonical(url: string): void {
    let link = this.doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.doc.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.doc.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }

  private ld(data: object | object[] | undefined): void {
    this.doc.head.querySelector('script#page-ld')?.remove();
    if (!data) return;
    const el = this.doc.createElement('script');
    el.id = 'page-ld';
    el.setAttribute('type', 'application/ld+json');
    // Escaping < keeps text from a guide from closing the script tag early.
    el.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
    this.doc.head.appendChild(el);
  }
}
