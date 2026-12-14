import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminService } from './admin.service';
import { Category } from './admin.models';
import { errorMessage } from '../core/api-error';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-admin-categories',
  imports: [FormsModule, Icon],
  template: `
    <div class="page-head">
      <div>
        <h1 class="page-title">Categories</h1>
        <p class="sub">Group guides by style. Members see them as filters in the library, in this order.</p>
      </div>
    </div>

    <div class="grid">
      <section class="card add-card">
        <div class="card-head"><h2>Add a category</h2></div>
        <form (ngSubmit)="add()">
          <div class="field">
            <label for="newName">Name</label>
            <input id="newName" name="newName" placeholder="e.g. Captions" [(ngModel)]="newName" maxlength="60" />
          </div>
          <button type="submit" class="btn btn-primary btn-block" [disabled]="busy() || !newName.trim()"><app-icon name="plus" [size]="16" />Add category</button>
        </form>
      </section>

      <div>
        @if (error()) { <div class="alert alert-error mb" role="alert"><app-icon name="alert" [size]="16" />{{ error() }}</div> }

        @if (categories().length) {
          <div class="table-card">
            <ul class="rows">
              @for (c of categories(); track c.id; let i = $index; let last = $last) {
                <li>
                  @if (editing() === c.id) {
                    <input class="input grow" [(ngModel)]="editName" (keydown.enter)="rename(c)" (keydown.escape)="editing.set(null)" aria-label="Category name" />
                    <button type="button" class="btn btn-primary btn-sm" (click)="rename(c)">Save</button>
                    <button type="button" class="btn btn-plain btn-sm" (click)="editing.set(null)">Cancel</button>
                  } @else {
                    <span class="order">
                      <button type="button" class="btn btn-plain btn-icon btn-sm" [disabled]="i === 0 || busy()" (click)="move(i, -1)" aria-label="Move up"><app-icon name="arrow-up" [size]="15" /></button>
                      <button type="button" class="btn btn-plain btn-icon btn-sm" [disabled]="last || busy()" (click)="move(i, 1)" aria-label="Move down"><app-icon name="arrow-down" [size]="15" /></button>
                    </span>
                    <span class="grow"><strong>{{ c.name }}</strong><small>{{ c.guideCount || 0 }} {{ c.guideCount === 1 ? 'guide' : 'guides' }}</small></span>
                    <button type="button" class="btn btn-secondary btn-sm" (click)="startEdit(c)"><app-icon name="edit" [size]="14" />Rename</button>
                    <button type="button" class="btn btn-plain btn-icon btn-sm del" [disabled]="busy()" (click)="remove(c)" [attr.aria-label]="'Delete ' + c.name"><app-icon name="trash" [size]="15" /></button>
                  }
                </li>
              }
            </ul>
          </div>
        } @else if (!loading()) {
          <div class="empty">
            <div class="ic"><app-icon name="folder" [size]="22" /></div>
            <h3>No categories yet</h3>
            <p>Add one on the left, like Captions or Transitions.</p>
          </div>
        } @else {
          <div class="skel" style="height:180px"></div>
        }
      </div>
    </div>
  `,
  styles: `
    .grid{display:grid;gap:20px;align-items:start}
    @media (min-width:900px){.grid{grid-template-columns:300px 1fr}}
    h2{font-size:16px;font-weight:600}
    .mb{margin-bottom:14px}
    .rows{list-style:none;margin:0;padding:0}
    .rows li{display:flex;align-items:center;gap:8px;padding:10px 14px;min-height:60px}
    .rows li+li{border-top:1px solid var(--line)}
    .order{display:flex;gap:0}
    .grow{flex:1;min-width:0;display:flex;flex-direction:column}
    .grow small{color:var(--text-3);font-size:13px}
    .del:hover{color:var(--bad);background:var(--bad-50)}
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
