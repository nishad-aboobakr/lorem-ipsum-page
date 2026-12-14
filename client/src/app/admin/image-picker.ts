import { Component, inject, input, model, signal } from '@angular/core';
import { AdminService } from './admin.service';
import { mediaUrl } from '../core/config';
import { errorMessage } from '../core/api-error';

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
  template: `
    <div class="picker">
      <div class="thumb" [class.empty]="!value()">
        @if (value()) { <img [src]="src()" alt="" /> } @else { <span>9:16</span> }
      </div>
      <div class="side">
        <strong>{{ label() }}</strong>
        <p class="hint">{{ hint() }}</p>
        <div class="row">
          <button type="button" class="btn-ghost" [disabled]="busy()" (click)="file.click()">
            {{ busy() ? 'Uploading…' : value() ? 'Replace' : 'Upload picture' }}
          </button>
          @if (value() && !busy()) {
            <button type="button" class="btn-ghost" (click)="value.set('')">Remove</button>
          }
        </div>
        <input #file type="file" accept="image/jpeg,image/png,image/webp" hidden (change)="pick($event)" />
        @if (error()) { <p class="msg err">{{ error() }}</p> }
      </div>
    </div>
  `,
  styles: `
    .picker{display:flex;gap:14px;align-items:flex-start;margin-bottom:16px}
    .thumb{width:90px;aspect-ratio:9/16;border-radius:10px;overflow:hidden;background:#f4f4f5;flex-shrink:0;display:flex;align-items:center;justify-content:center}
    .thumb.empty{border:1px dashed var(--line)}
    .thumb span{color:var(--faint);font-size:12px;font-weight:600}
    .thumb img{width:100%;height:100%;object-fit:cover}
    .side{min-width:0}
    .hint{color:var(--faint);font-size:13px;margin:2px 0 8px}
    .row{display:flex;gap:8px;flex-wrap:wrap}
    .msg{margin-top:6px}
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
