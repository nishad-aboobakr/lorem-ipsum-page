import { Component, inject, input, model, signal } from '@angular/core';
import { AdminService } from './admin.service';
import { mediaUrl } from '../core/config';
import { errorMessage } from '../core/api-error';
import { Icon } from '../shared/icon';

const MAX_SIDE = 1280; // a 9:16 reel thumbnail ends up 720 × 1280 at most

/** Shrinks a picture in the browser and returns it as WebP (or JPEG where WebP can't be made). */
async function shrink(file: File): Promise<{ data: string; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  for (const quality of [0.82, 0.7, 0.55]) {
    let data = canvas.toDataURL('image/webp', quality);
    if (!data.startsWith('data:image/webp')) data = canvas.toDataURL('image/jpeg', quality);
    if (data.length < 1.9 * 1024 * 1024) return { data, width, height };
  }
  throw new Error('too big');
}

@Component({
  selector: 'app-image-picker',
  imports: [Icon],
  template: `
    <div class="picker">
      <button type="button" class="thumb" [class.empty]="!value()" [disabled]="busy()" (click)="file.click()" [attr.aria-label]="(value() ? 'Replace ' : 'Upload ') + label()">
        @if (busy()) { <span class="spin"></span> }
        @else if (value()) { <img [src]="src()" alt="" /> }
        @else { <app-icon name="image" [size]="22" /><span>9:16</span> }
      </button>
      <div class="side">
        <strong>{{ label() }}</strong>
        <p class="hint">{{ hint() }}</p>
        <div class="row">
          <button type="button" class="btn btn-secondary btn-sm" [disabled]="busy()" (click)="file.click()">
            {{ busy() ? 'Uploading…' : value() ? 'Replace' : 'Upload' }}
          </button>
          @if (value() && !busy()) {
            <button type="button" class="btn btn-plain btn-sm" (click)="value.set('')">Remove</button>
          }
        </div>
        <input #file type="file" accept="image/jpeg,image/png,image/webp" hidden (change)="pick($event)" />
        @if (error()) { <p class="msg err">{{ error() }}</p> }
      </div>
    </div>
  `,
  styles: `
    .picker{display:flex;gap:14px;align-items:flex-start}
    :host{display:block}
    :host+:host{margin-top:16px;padding-top:16px;border-top:1px solid var(--line)}
    .thumb{width:76px;aspect-ratio:9/16;border-radius:10px;overflow:hidden;background:var(--soft);flex-shrink:0;display:flex;flex-direction:column;gap:4px;align-items:center;justify-content:center;border:1px solid var(--line);padding:0;color:var(--text-3)}
    .thumb.empty{border:1.5px dashed var(--line-2)}
    .thumb.empty:hover{border-color:var(--brand-tx);color:var(--brand-tx)}
    .thumb span{font-size:11px;font-weight:600}
    .thumb img{width:100%;height:100%;object-fit:cover}
    .spin{width:20px;height:20px;border:2px solid var(--line-2);border-top-color:var(--brand-tx);border-radius:50%;animation:spin .8s linear infinite}
    @keyframes spin{to{transform:rotate(360deg)}}
    .side{min-width:0}
    .side strong{font-size:14px}
    .hint{color:var(--text-3);font-size:13px;margin:2px 0 10px}
    .row{display:flex;gap:6px;flex-wrap:wrap}
  `,
})
export class ImagePicker {
  readonly label = input.required<string>();
  readonly hint = input('');
  /** The stored picture: /api/images/<id>, or an older https link. */
  readonly value = model('');

  private admin = inject(AdminService);
  protected busy = signal(false);
  protected error = signal('');
  protected src = () => mediaUrl(this.value());

  async pick(event: Event): Promise<void> {
    event.stopPropagation();
    const el = event.target as HTMLInputElement;
    const chosen = el.files?.[0];
    el.value = '';
    if (!chosen) return;
    this.error.set('');
    if (!/^image\/(jpeg|png|webp)$/.test(chosen.type)) {
      this.error.set('Pick a JPEG, PNG or WebP picture.');
      return;
    }
    this.busy.set(true);
    try {
      const { data, width, height } = await shrink(chosen);
      const { url } = await this.admin.uploadImage(data, width, height);
      this.value.set(url);
    } catch (err) {
      this.error.set(err instanceof Error && err.message === 'too big'
        ? 'That picture is too big. Try a smaller one.'
        : err instanceof Error && !('status' in err) ? "That picture couldn't be read. Try another file." : errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }
}
