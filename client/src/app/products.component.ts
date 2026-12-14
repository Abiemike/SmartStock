import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, apiErrorMessage } from './api.service';
import { AuthService } from './auth.service';
import { Category, Product, Supplier } from './models';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-heading">
      <div><p class="eyebrow">CATALOG</p><h1>Products<span class="heading-dot">.</span></h1><p class="subtitle">Manage the items you stock and track.</p></div>
      @if (auth.hasAnyRole('Super Admin', 'Inventory Manager')) {
        <button class="button button-primary" (click)="openNew()">＋ <span>Add product</span></button>
      }
    </div>
    @if (error) { <div class="alert alert-error">{{ error }}</div> }
    <section class="panel">
      <div class="toolbar">
        <div class="search-box"><span>⌕</span><input aria-label="Search products" placeholder="Search by name or SKU…" [(ngModel)]="search" /></div>
        <span class="result-count">{{ filteredProducts.length }} products</span>
      </div>
      @if (loading) { <div class="loading-card">Loading products…</div> }
      @else if (loadError) { <div class="empty-state">Products could not be loaded. Fix the API connection and try again.</div> }
      @else if (filteredProducts.length) {
        <div class="table-wrap">
          <table>
            <thead><tr><th>PRODUCT</th><th>CATEGORY</th><th>SUPPLIER</th><th>UNIT</th><th>STATUS</th>@if (auth.hasAnyRole('Super Admin', 'Inventory Manager')) { <th><span class="sr-only">Actions</span></th> }</tr></thead>
            <tbody>
              @for (product of filteredProducts; track product.id) {
                <tr>
                  <td><div class="product-cell"><span class="product-avatar">{{ product.name.charAt(0).toUpperCase() }}</span><span><strong>{{ product.name }}</strong><small class="cell-sub">{{ product.sku }}</small></span></div></td>
                  <td>{{ categoryName(product.categoryId) }}</td><td>{{ supplierName(product.supplierId) }}</td>
                  <td>{{ product.unitOfMeasure }}</td><td><span class="badge" [class.badge-green]="product.isActive" [class.badge-muted]="!product.isActive">{{ product.isActive ? 'Active' : 'Inactive' }}</span></td>
                  @if (auth.hasAnyRole('Super Admin', 'Inventory Manager')) {
                    <td><div class="row-actions"><button class="icon-button" aria-label="Edit product" (click)="openEdit(product)">✎</button><button class="icon-button danger" aria-label="Delete product" (click)="delete(product)">×</button></div></td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else { <div class="empty-state">{{ search ? 'No products match your search.' : 'No products yet. Add your first product to get started.' }}</div> }
    </section>

    @if (editing) {
      <div class="modal-backdrop" (click)="close()" (keydown.escape)="close()">
        <section class="modal" role="dialog" aria-modal="true" aria-labelledby="product-dialog-title" (click)="$event.stopPropagation()">
          <div class="modal-heading"><div><p class="eyebrow">{{ draft.id ? 'UPDATE CATALOG' : 'NEW ITEM' }}</p><h2 id="product-dialog-title">{{ draft.id ? 'Edit product' : 'Add product' }}</h2></div><button class="icon-button" aria-label="Close dialog" (click)="close()">×</button></div>
          @if (formError) { <div class="alert alert-error">{{ formError }}</div> }
          <form (ngSubmit)="save()">
            <label>Product name<input name="name" required maxlength="200" [(ngModel)]="draft.name" placeholder="e.g. Cotton work gloves" /></label>
            <div class="form-row">
              <label>SKU<input name="sku" required maxlength="64" [(ngModel)]="draft.sku" placeholder="e.g. PPE-104" /></label>
              <label>Unit of measure<input name="unit" required maxlength="32" [(ngModel)]="draft.unitOfMeasure" placeholder="PCS" /></label>
            </div>
            <div class="form-row">
              <label>Category<select name="category" [(ngModel)]="draft.categoryId"><option value="">Unassigned</option>@for (category of categories; track category.id) { <option [value]="category.id">{{ category.name }}</option> }</select></label>
              <label>Supplier<select name="supplier" [(ngModel)]="draft.supplierId"><option value="">Unassigned</option>@for (supplier of suppliers; track supplier.id) { <option [value]="supplier.id">{{ supplier.name }}</option> }</select></label>
            </div>
            <label class="checkbox-label"><input name="active" type="checkbox" [(ngModel)]="draft.isActive" /> Product is active</label>
            <div class="modal-actions"><button type="button" class="button button-secondary" (click)="close()">Cancel</button><button class="button button-primary" [disabled]="saving">{{ saving ? 'Saving…' : 'Save product' }}</button></div>
          </form>
        </section>
      </div>
    }
  `
})
export class ProductsComponent implements OnInit {
  private readonly api = inject(ApiService);
  protected readonly auth = inject(AuthService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  products: Product[] = [];
  categories: Category[] = [];
  suppliers: Supplier[] = [];
  search = '';
  loading = true;
  saving = false;
  editing = false;
  error = '';
  loadError = '';
  formError = '';
  draft = this.emptyDraft();

  get filteredProducts(): Product[] {
    const term = this.search.trim().toLowerCase();
    return this.products.filter(product =>
      !term || product.name.toLowerCase().includes(term) || product.sku.toLowerCase().includes(term)
    );
  }

  ngOnInit(): void {
    this.load();
    this.api.categories().subscribe({
      next: rows => {
        this.categories = rows;
        this.changeDetector.markForCheck();
      },
      error: error => {
        this.error = apiErrorMessage(error);
        this.changeDetector.markForCheck();
      }
    });
    this.api.suppliers().subscribe({
      next: rows => {
        this.suppliers = rows;
        this.changeDetector.markForCheck();
      },
      error: error => {
        this.error = apiErrorMessage(error);
        this.changeDetector.markForCheck();
      }
    });
  }

  categoryName(id: string | null): string {
    return this.categories.find(category => category.id === id)?.name ?? '—';
  }

  supplierName(id: string | null): string {
    return this.suppliers.find(supplier => supplier.id === id)?.name ?? '—';
  }

  openNew(): void {
    this.draft = this.emptyDraft();
    this.formError = '';
    this.editing = true;
  }

  openEdit(product: Product): void {
    this.draft = { ...product };
    this.formError = '';
    this.editing = true;
  }

  close(): void {
    this.editing = false;
  }

  save(): void {
    this.saving = true;
    this.formError = '';
    const { id, ...draft } = this.draft;
    const payload = {
      ...draft,
      categoryId: draft.categoryId || null,
      supplierId: draft.supplierId || null
    };
    this.api.saveProduct(payload, id).subscribe({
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

  delete(product: Product): void {
    if (!window.confirm(`Delete "${product.name}"? Products with inventory history should be deactivated instead.`)) return;
    this.api.deleteProduct(product.id).subscribe({
      next: () => this.load(),
      error: error => {
        this.error = apiErrorMessage(error);
        this.changeDetector.markForCheck();
      }
    });
  }

  private load(): void {
    this.loading = true;
    this.loadError = '';
    this.api.products().subscribe({
      next: rows => {
        this.products = rows;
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

  private emptyDraft(): Omit<Product, 'id'> & { id?: string } {
    return { id: undefined, sku: '', name: '', unitOfMeasure: 'PCS', isActive: true, categoryId: null, supplierId: null };
  }
}
