import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { ApiService, apiErrorMessage } from './api.service';
import { AuthService } from './auth.service';
import { Category, Supplier, Warehouse } from './models';

type CatalogResource = 'categories' | 'suppliers' | 'warehouses';
type CatalogRow = Category | Supplier | Warehouse;

interface CatalogForm {
  name: string;
  description: string;
  email: string;
  phone: string;
  address: string;
  code: string;
  isActive: boolean;
}

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-heading">
      <div><p class="eyebrow">CATALOG MANAGEMENT</p><h1>{{ title }}<span class="heading-dot">.</span></h1><p class="subtitle">{{ description }}</p></div>
      @if (auth.hasAnyRole('Super Admin', 'Inventory Manager')) {
        <button class="button button-primary" (click)="openNew()">＋ <span>Add {{ singular }}</span></button>
      }
    </div>
    @if (error) { <div class="alert alert-error">{{ error }}</div> }
    <section class="panel">
      <div class="panel-heading panel-heading-alone"><div><h2>{{ title }} list</h2><p>{{ rows.length }} {{ title.toLowerCase() }} configured</p></div></div>
      @if (loading) { <div class="loading-card">Loading {{ title.toLowerCase() }}…</div> }
      @else if (loadError) { <div class="empty-state">{{ title }} could not be loaded. Check the API connection and try again.</div> }
      @else if (rows.length) {
        <div class="table-wrap">
          @switch (resource) {
            @case ('categories') {
              <table><thead><tr><th>NAME</th><th>DESCRIPTION</th>@if (canManageCatalog) { <th><span class="sr-only">Actions</span></th> }</tr></thead><tbody>
                @for (row of categories; track row.id) { <tr><td><strong>{{ row.name }}</strong></td><td class="muted">{{ row.description || '—' }}</td>@if (canManageCatalog) { <td><div class="row-actions"><button class="icon-button" aria-label="Edit category" (click)="openEdit(row)">✎</button><button class="icon-button danger" aria-label="Delete category" (click)="delete(row)">×</button></div></td> }</tr> }
              </tbody></table>
            }
            @case ('suppliers') {
              <table><thead><tr><th>SUPPLIER</th><th>CONTACT</th><th>PHONE</th><th>STATUS</th>@if (canManageCatalog) { <th><span class="sr-only">Actions</span></th> }</tr></thead><tbody>
                @for (row of suppliers; track row.id) { <tr><td><strong>{{ row.name }}</strong><small class="cell-sub">{{ row.address || 'No address' }}</small></td><td>{{ row.email || '—' }}</td><td>{{ row.phone || '—' }}</td><td><span class="badge" [class.badge-green]="row.isActive" [class.badge-muted]="!row.isActive">{{ row.isActive ? 'Active' : 'Inactive' }}</span></td>@if (canManageCatalog) { <td><div class="row-actions"><button class="icon-button" aria-label="Edit supplier" (click)="openEdit(row)">✎</button><button class="icon-button danger" aria-label="Delete supplier" (click)="delete(row)">×</button></div></td> }</tr> }
              </tbody></table>
            }
            @case ('warehouses') {
              <table><thead><tr><th>CODE</th><th>WAREHOUSE</th>@if (canManageCatalog) { <th><span class="sr-only">Actions</span></th> }</tr></thead><tbody>
                @for (row of warehouses; track row.id) { <tr><td><span class="code-chip">{{ row.code }}</span></td><td><strong>{{ row.name }}</strong></td>@if (canManageCatalog) { <td><div class="row-actions"><button class="icon-button" aria-label="Edit warehouse" (click)="openEdit(row)">✎</button><button class="icon-button danger" aria-label="Delete warehouse" (click)="delete(row)">×</button></div></td> }</tr> }
              </tbody></table>
            }
          }
        </div>
      } @else { <div class="empty-state">No {{ title.toLowerCase() }} yet. Add your first {{ singular }} to get started.</div> }
    </section>

    @if (editing) {
      <div class="modal-backdrop" (click)="close()" (keydown.escape)="close()">
        <section class="modal" role="dialog" aria-modal="true" [attr.aria-labelledby]="'catalog-dialog-title'" (click)="$event.stopPropagation()">
          <div class="modal-heading"><div><p class="eyebrow">{{ editingId ? 'UPDATE CATALOG' : 'NEW ENTRY' }}</p><h2 id="catalog-dialog-title">{{ editingId ? 'Edit' : 'Add' }} {{ singular }}</h2></div><button class="icon-button" aria-label="Close dialog" (click)="close()">×</button></div>
          @if (formError) { <div class="alert alert-error">{{ formError }}</div> }
          <form (ngSubmit)="save()">
            @if (resource === 'warehouses') { <label>Warehouse code<input name="code" required maxlength="32" [(ngModel)]="form.code" placeholder="e.g. WH-NORTH" /></label> }
            <label>{{ resource === 'warehouses' ? 'Warehouse name' : 'Name' }}<input name="name" required maxlength="200" [(ngModel)]="form.name" placeholder="Name" /></label>
            @if (resource === 'categories') { <label>Description<textarea name="description" rows="3" maxlength="500" [(ngModel)]="form.description" placeholder="Optional details"></textarea></label> }
            @if (resource === 'suppliers') {
              <div class="form-row"><label>Email<input name="email" type="email" maxlength="200" [(ngModel)]="form.email" /></label><label>Phone<input name="phone" maxlength="32" [(ngModel)]="form.phone" /></label></div>
              <label>Address<input name="address" maxlength="300" [(ngModel)]="form.address" /></label>
              <label class="checkbox-label"><input name="active" type="checkbox" [(ngModel)]="form.isActive" /> Supplier is active</label>
            }
            <div class="modal-actions"><button type="button" class="button button-secondary" (click)="close()">Cancel</button><button class="button button-primary" [disabled]="saving">{{ saving ? 'Saving…' : 'Save ' + singular }}</button></div>
          </form>
        </section>
      </div>
    }
  `
})
export class CatalogComponent implements OnInit {
  private readonly api = inject(ApiService);
  protected readonly auth = inject(AuthService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute);
  resource: CatalogResource = 'categories';
  rows: CatalogRow[] = [];
  loading = true;
  saving = false;
  editing = false;
  editingId?: string;
  error = '';
  loadError = '';
  formError = '';
  form = this.emptyForm();

  get title(): string {
    return this.resource.charAt(0).toUpperCase() + this.resource.slice(1);
  }

  get canManageCatalog(): boolean {
    return this.auth.hasAnyRole('Super Admin', 'Inventory Manager');
  }

  get singular(): string {
    return this.resource === 'categories' ? 'category' : this.resource === 'suppliers' ? 'supplier' : 'warehouse';
  }

  get description(): string {
    return this.resource === 'categories'
      ? 'Organize your products into clear groups.'
      : this.resource === 'suppliers'
        ? 'Keep supplier contact details close at hand.'
        : 'Manage the locations where inventory is stored.';
  }

  get categories(): Category[] {
    return this.rows as Category[];
  }

  get suppliers(): Supplier[] {
    return this.rows as Supplier[];
  }

  get warehouses(): Warehouse[] {
    return this.rows as Warehouse[];
  }

  ngOnInit(): void {
    this.route.data.subscribe(data => {
      this.resource = data['resource'] as CatalogResource;
      this.load();
    });
  }

  openNew(): void {
    this.form = this.emptyForm();
    this.editingId = undefined;
    this.formError = '';
    this.editing = true;
  }

  openEdit(row: CatalogRow): void {
    this.editingId = row.id;
    this.form = {
      name: row.name,
      description: 'description' in row ? row.description ?? '' : '',
      email: 'email' in row ? row.email ?? '' : '',
      phone: 'phone' in row ? row.phone ?? '' : '',
      address: 'address' in row ? row.address ?? '' : '',
      code: 'code' in row ? row.code : '',
      isActive: 'isActive' in row ? row.isActive : true
    };
    this.formError = '';
    this.editing = true;
  }

  close(): void {
    this.editing = false;
  }

  save(): void {
    let request: Observable<unknown>;
    switch (this.resource) {
      case 'categories':
        request = this.api.saveCategory({ name: this.form.name, description: this.form.description || null }, this.editingId);
        break;
      case 'suppliers':
        request = this.api.saveSupplier({
          name: this.form.name,
          email: this.form.email || null,
          phone: this.form.phone || null,
          address: this.form.address || null,
          isActive: this.form.isActive
        }, this.editingId);
        break;
      case 'warehouses':
        request = this.api.saveWarehouse({ code: this.form.code, name: this.form.name }, this.editingId);
        break;
    }

    this.saving = true;
    this.formError = '';
    request.subscribe({
      next: () => {
        this.saving = false;
        this.editing = false;
        this.changeDetector.markForCheck();
        this.load();
      },
      error: error => {
        this.formError = apiErrorMessage(error);
        this.saving = false;
        this.changeDetector.markForCheck();
      }
    });
  }

  delete(row: CatalogRow): void {
    if (!window.confirm(`Delete "${row.name}"?`)) return;
    let request: Observable<void>;
    switch (this.resource) {
      case 'categories': request = this.api.deleteCategory(row.id); break;
      case 'suppliers': request = this.api.deleteSupplier(row.id); break;
      case 'warehouses': request = this.api.deleteWarehouse(row.id); break;
    }
    request.subscribe({
      next: () => this.load(),
      error: error => {
        this.error = apiErrorMessage(error);
        this.changeDetector.markForCheck();
      }
    });
  }

  private load(): void {
    this.loading = true;
    this.error = '';
    this.loadError = '';
    const request: Observable<CatalogRow[]> = this.resource === 'categories'
      ? this.api.categories()
      : this.resource === 'suppliers'
        ? this.api.suppliers()
        : this.api.warehouses();
    request.subscribe({
      next: rows => {
        this.rows = rows;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: error => {
        this.error = apiErrorMessage(error);
        this.loadError = this.error;
        this.loading = false;
        this.changeDetector.markForCheck();
      }
    });
  }

  private emptyForm(): CatalogForm {
    return { name: '', description: '', email: '', phone: '', address: '', code: '', isActive: true };
  }
}
