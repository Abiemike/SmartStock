import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, apiErrorMessage } from './api.service';
import { InventoryBalance, InventoryTransaction, Product, Warehouse } from './models';

type ReportMode = 'stock' | 'low-stock' | 'transactions';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-heading">
      <div><p class="eyebrow">INSIGHTS</p><h1>Reports<span class="heading-dot">.</span></h1><p class="subtitle">A clear view of your inventory health and movement.</p></div>
      <button class="button button-secondary" (click)="load()">↻ <span>Refresh report</span></button>
    </div>
    @if (error) { <div class="alert alert-error">{{ error }}</div> }
    <section class="panel">
      <div class="report-toolbar">
        <div class="tabs" role="tablist" aria-label="Report type">
          <button class="tab" [class.selected]="mode === 'stock'" (click)="setMode('stock')">Stock levels</button>
          <button class="tab" [class.selected]="mode === 'low-stock'" (click)="setMode('low-stock')">Low stock</button>
          <button class="tab" [class.selected]="mode === 'transactions'" (click)="setMode('transactions')">Transactions</button>
        </div>
        @if (mode === 'transactions') {
          <div class="date-filters"><label>From<input type="date" [(ngModel)]="from" (change)="load()" /></label><label>To<input type="date" [(ngModel)]="to" (change)="load()" /></label></div>
        }
      </div>
      @if (loading) { <div class="loading-card">Building report…</div> }
      @else if (loadError) { <div class="empty-state">This report could not be loaded. Check the API connection and try again.</div> }
      @else if (mode === 'stock' || mode === 'low-stock') {
        @if (balances.length) {
          <div class="table-wrap"><table><thead><tr><th>PRODUCT</th><th>WAREHOUSE</th><th>ON HAND</th><th>RESERVED</th><th>AVAILABLE</th><th>LAST UPDATED</th></tr></thead><tbody>
            @for (row of balances; track row.productId + row.warehouseId) {
              <tr><td><strong>{{ productName(row.productId) }}</strong><small class="cell-sub">{{ sku(row.productId) }}</small></td><td>{{ warehouseName(row.warehouseId) }}</td><td>{{ row.quantityOnHand | number:'1.0-2' }}</td><td>{{ row.quantityReserved | number:'1.0-2' }}</td><td><span class="quantity-available" [class.text-danger]="row.availableQuantity <= 5">{{ row.availableQuantity | number:'1.0-2' }}</span></td><td class="muted">{{ row.lastUpdatedAt | date:'MMM d, y · h:mm a' }}</td></tr>
            }
          </tbody></table></div>
        } @else { <div class="empty-state">{{ mode === 'low-stock' ? 'No items are currently below the threshold.' : 'No stock balances are available yet.' }}</div> }
      } @else {
        @if (transactions.length) {
          <div class="table-wrap"><table><thead><tr><th>DATE</th><th>PRODUCT</th><th>TYPE</th><th>WAREHOUSE</th><th>QUANTITY</th><th>REFERENCE</th></tr></thead><tbody>
            @for (tx of transactions; track tx.id) {
              <tr><td class="muted">{{ tx.transactionDate | date:'MMM d, y · h:mm a' }}</td><td><strong>{{ productName(tx.productId) }}</strong><small class="cell-sub">{{ sku(tx.productId) }}</small></td><td><span class="badge" [class.badge-green]="tx.type === 1 || tx.type === 4" [class.badge-red]="tx.type === 2 || tx.type === 5">{{ transactionType(tx.type) }}</span></td><td>{{ warehouseName(tx.warehouseId) }}</td><td class="quantity">{{ tx.quantity | number:'1.0-2' }}</td><td>{{ tx.reference || '—' }}</td></tr>
            }
          </tbody></table></div>
        } @else { <div class="empty-state">No transactions match the selected date range.</div> }
      }
    </section>
  `
})
export class ReportsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  mode: ReportMode = 'stock';
  products: Product[] = [];
  warehouses: Warehouse[] = [];
  balances: InventoryBalance[] = [];
  transactions: InventoryTransaction[] = [];
  from = '';
  to = '';
  loading = true;
  error = '';
  loadError = '';

  ngOnInit(): void {
    this.api.products().subscribe({
      next: rows => {
        this.products = rows;
        this.changeDetector.markForCheck();
      },
      error: error => {
        this.error = apiErrorMessage(error);
        this.changeDetector.markForCheck();
      }
    });
    this.api.warehouses().subscribe({
      next: rows => {
        this.warehouses = rows;
        this.changeDetector.markForCheck();
      },
      error: error => {
        this.error = apiErrorMessage(error);
        this.changeDetector.markForCheck();
      }
    });
    this.load();
  }

  setMode(mode: ReportMode): void {
    this.mode = mode;
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.loadError = '';
    if (this.mode === 'transactions') {
      this.api.transactions(this.from || undefined, this.to || undefined).subscribe({
        next: rows => {
          this.transactions = rows;
          this.loading = false;
          this.changeDetector.markForCheck();
        },
        error: error => this.fail(error)
      });
      return;
    }

    const request = this.mode === 'stock' ? this.api.stock() : this.api.lowStock();
    request.subscribe({
      next: rows => {
        this.balances = rows;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: error => this.fail(error)
    });
  }

  productName(id: string): string {
    return this.products.find(item => item.id === id)?.name ?? 'Unknown product';
  }

  sku(id: string): string {
    return this.products.find(item => item.id === id)?.sku ?? id.slice(0, 8);
  }

  warehouseName(id: string): string {
    return this.warehouses.find(item => item.id === id)?.name ?? 'Unknown warehouse';
  }

  transactionType(type: number): string {
    return ({ 1: 'Receipt', 2: 'Issue', 3: 'Adjustment', 4: 'Transfer in', 5: 'Transfer out', 6: 'Reserved', 7: 'Released' } as Record<number, string>)[type] ?? 'Movement';
  }

  private fail(error: unknown): void {
    this.error = apiErrorMessage(error);
    this.loadError = this.error;
    this.loading = false;
    this.changeDetector.markForCheck();
  }
}
