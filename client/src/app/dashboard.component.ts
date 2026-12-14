import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService, apiErrorMessage } from './api.service';
import { InventoryBalance, InventoryTransaction, Product, Warehouse } from './models';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="page-heading">
      <div>
        <p class="eyebrow">OVERVIEW</p>
        <h1>Good day<span class="heading-dot">.</span></h1>
        <p class="subtitle">Here’s what’s happening across your inventory today.</p>
      </div>
      <a class="button button-primary" routerLink="/inventory">＋ <span>Stock action</span></a>
    </div>

    @if (error) { <div class="alert alert-error">{{ error }}</div> }
    @if (loading) { <div class="loading-card">Loading your inventory overview…</div> }
    @if (!loading && !error) {
      <div class="metric-grid">
        <article class="metric-card">
          <div class="metric-top"><span class="metric-icon icon-blue">◫</span><span class="metric-trend">ACTIVE</span></div>
          <p class="metric-label">Total products</p><div class="metric-value">{{ products.length }}</div>
          <p class="metric-foot">{{ activeProducts }} active in catalog</p>
        </article>
        <article class="metric-card">
          <div class="metric-top"><span class="metric-icon icon-green">▦</span><span class="metric-trend">ON HAND</span></div>
          <p class="metric-label">Units in stock</p><div class="metric-value">{{ totalOnHand | number:'1.0-2' }}</div>
          <p class="metric-foot">Across {{ warehouses.length }} warehouse{{ warehouses.length === 1 ? '' : 's' }}</p>
        </article>
        <article class="metric-card">
          <div class="metric-top"><span class="metric-icon icon-amber">!</span><span class="metric-trend">ATTENTION</span></div>
          <p class="metric-label">Low stock items</p><div class="metric-value">{{ lowStockCount }}</div>
          <p class="metric-foot">At or below reorder threshold</p>
        </article>
        <article class="metric-card">
          <div class="metric-top"><span class="metric-icon icon-violet">↗</span><span class="metric-trend">RECENT</span></div>
          <p class="metric-label">Stock movements</p><div class="metric-value">{{ transactions.length }}</div>
          <p class="metric-foot">Latest recorded activity</p>
        </article>
      </div>

      <div class="content-grid dashboard-grid">
        <section class="panel">
          <div class="panel-heading">
            <div><h2>Recent movements</h2><p>Latest activity recorded in your inventory</p></div>
            <a class="text-link" routerLink="/reports">View reports <span>→</span></a>
          </div>
          @if (recentTransactions.length) {
            <div class="table-wrap">
              <table>
                <thead><tr><th>PRODUCT</th><th>TYPE</th><th>WAREHOUSE</th><th>QUANTITY</th><th>DATE</th></tr></thead>
                <tbody>
                  @for (tx of recentTransactions; track tx.id) {
                    <tr>
                      <td><strong>{{ productName(tx.productId) }}</strong><small class="cell-sub">{{ sku(tx.productId) }}</small></td>
                      <td><span class="badge" [class.badge-green]="tx.type === 1 || tx.type === 4" [class.badge-red]="tx.type === 2 || tx.type === 5">{{ transactionType(tx.type) }}</span></td>
                      <td>{{ warehouseName(tx.warehouseId) }}</td>
                      <td class="quantity">{{ tx.quantity | number:'1.0-2' }}</td>
                      <td class="muted">{{ tx.transactionDate | date:'MMM d, y · h:mm a' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          } @else { <div class="empty-state">No stock movements yet. Record a receipt or adjustment to get started.</div> }
        </section>

        <section class="panel low-stock-panel">
          <div class="panel-heading">
            <div><h2>Needs attention</h2><p>Items running low on available stock</p></div>
            <span class="count-pill">{{ lowStockCount }}</span>
          </div>
          @if (lowStockItems.length) {
            <div class="attention-list">
              @for (item of lowStockItems.slice(0, 6); track item.productId + item.warehouseId) {
                <div class="attention-row">
                  <span class="attention-mark">!</span>
                  <div class="attention-name"><strong>{{ productName(item.productId) }}</strong><small>{{ warehouseName(item.warehouseId) }}</small></div>
                  <span class="attention-qty">{{ item.availableQuantity | number:'1.0-2' }}</span>
                </div>
              }
            </div>
            @if (lowStockItems.length > 6) { <a class="text-link panel-link" routerLink="/reports">See all {{ lowStockItems.length }} items →</a> }
          } @else { <div class="empty-state compact">All items are above the low-stock threshold.</div> }
        </section>
      </div>

      <section class="quick-actions">
        <div><p class="eyebrow">QUICK ACTIONS</p><h2>Keep things moving</h2></div>
        <a routerLink="/inventory" [queryParams]="{ action: 'receive' }"><span class="action-icon">＋</span><span><strong>Receive stock</strong><small>Add incoming inventory</small></span><b>→</b></a>
        <a routerLink="/products"><span class="action-icon purple">◫</span><span><strong>Add a product</strong><small>Expand your catalog</small></span><b>→</b></a>
        <a routerLink="/reports"><span class="action-icon amber">▥</span><span><strong>View reports</strong><small>Explore stock levels</small></span><b>→</b></a>
      </section>
    }
  `
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  loading = true;
  error = '';
  products: Product[] = [];
  warehouses: Warehouse[] = [];
  balances: InventoryBalance[] = [];
  lowStockItems: InventoryBalance[] = [];
  transactions: InventoryTransaction[] = [];

  get activeProducts(): number {
    return this.products.filter(product => product.isActive).length;
  }

  get totalOnHand(): number {
    return this.balances.reduce((total, balance) => total + balance.quantityOnHand, 0);
  }

  get lowStockCount(): number {
    return this.lowStockItems.length;
  }

  get recentTransactions(): InventoryTransaction[] {
    return this.transactions.slice(0, 6);
  }

  ngOnInit(): void {
    forkJoin({
      products: this.api.products(),
      warehouses: this.api.warehouses(),
      balances: this.api.stock(),
      lowStock: this.api.lowStock(),
      transactions: this.api.transactions()
    }).subscribe({
      next: result => {
        this.products = result.products;
        this.warehouses = result.warehouses;
        this.balances = result.balances;
        this.lowStockItems = result.lowStock;
        this.transactions = result.transactions;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: error => {
        this.error = apiErrorMessage(error);
        this.loading = false;
        this.changeDetector.markForCheck();
      }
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
}
