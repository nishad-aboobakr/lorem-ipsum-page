import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminService } from './admin.service';
import { Category } from './admin.models';
import { errorMessage } from '../core/api-error';

@Component({
  selector: 'app-admin-categories',
  imports: [FormsModule],
  template: `
    <h1 class="page-title">Categories</h1>
    <p class="sub">Group guides so members can browse by style.</p>

    <form class="add" (ngSubmit)="add()">
      <input name="newName" placeholder="New category, e.g. Captions" [(ngModel)]="newName" maxlength="60" aria-label="New category name" />
      <button type="submit" class="btn-red" [disabled]="busy() || !newName.trim()">Add</button>
    </form>
    <p class="msg err" aria-live="polite">{{ error() }}</p>

    @if (categories().length) {
      <ul class="rows">
        @for (c of categories(); track c.id; let i = $index; let last = $last) {
          <li>
            @if (editing() === c.id) {
              <input class="grow" [(ngModel)]="editName" (keydown.enter)="rename(c)" (keydown.escape)="editing.set(null)" aria-label="Category name" />
              <button type="button" class="btn-ghost" (click)="rename(c)">Save</button>
              <button type="button" class="btn-ghost" (click)="editing.set(null)">Cancel</button>
            } @else {
              <span class="grow"><strong>{{ c.name }}</strong> <small>{{ c.guideCount || 0 }} guides</small></span>
              <button type="button" class="icon" [disabled]="i === 0 || busy()" (click)="move(i, -1)" aria-label="Move up">↑</button>
              <button type="button" class="icon" [disabled]="last || busy()" (click)="move(i, 1)" aria-label="Move down">↓</button>
              <button type="button" class="btn-ghost" (click)="startEdit(c)">Rename</button>
              <button type="button" class="btn-ghost danger" [disabled]="busy()" (click)="remove(c)">Delete</button>
            }
          </li>
        }
      </ul>
    } @else if (!loading()) {
      <p class="sub">No categories yet.</p>
    }
  `,
  styles: `
    .add{display:flex;gap:10px;max-width:480px}
    .add input,.grow input,input.grow{flex:1;border:1px solid var(--line);border-radius:10px;padding:9px 12px;font:inherit}
    .rows{list-style:none;margin:8px 0 0;padding:0;border:1px solid var(--line);border-radius:14px;overflow:hidden;max-width:640px}
    .rows li{display:flex;align-items:center;gap:8px;padding:10px 14px}
    .rows li+li{border-top:1px solid var(--line)}
    .grow{flex:1}
    small{color:var(--faint);margin-left:6px}
    .icon{border:1px solid var(--line);background:#fff;border-radius:8px;width:32px;height:32px}
    .icon:disabled{opacity:.4;cursor:default}
    .danger{color:var(--red)}
  `,
})
export class AdminCategories implements OnInit {
  private admin = inject(AdminService);
  protected categories = signal<Category[]>([]);
  protected loading = signal(true);
  protected busy = signal(false);
  protected error = signal('');
  protected editing = signal<string | null>(null);
  protected newName = '';
  protected editName = '';

  async ngOnInit(): Promise<void> {
    await this.reload();
  }

  private async reload(): Promise<void> {
    try {
      this.categories.set(await this.admin.categories());
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.loading.set(false);
    }
  }

  private async run(fn: () => Promise<unknown>): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      await fn();
      await this.reload();
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }

  add(): Promise<void> {
    const name = this.newName.trim();
    return this.run(async () => {
      await this.admin.createCategory(name);
      this.newName = '';
    });
  }

  startEdit(c: Category): void {
    this.editName = c.name;
    this.editing.set(c.id);
  }

  rename(c: Category): Promise<void> {
    const name = this.editName.trim();
    return this.run(async () => {
      await this.admin.updateCategory(c.id, { name });
      this.editing.set(null);
    });
  }

  move(index: number, delta: number): Promise<void> {
    const list = [...this.categories()];
    const [item] = list.splice(index, 1);
    list.splice(index + delta, 0, item);
    this.categories.set(list);
    return this.run(() => Promise.all(list.map((c, i) => (c.order === i ? null : this.admin.updateCategory(c.id, { order: i })))));
  }

  remove(c: Category): Promise<void> {
    if (!confirm(`Delete the category "${c.name}"?`)) return Promise.resolve();
    return this.run(() => this.admin.deleteCategory(c.id));
  }
}
