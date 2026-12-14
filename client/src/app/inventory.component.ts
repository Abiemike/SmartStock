import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, Observable } from 'rxjs';
import { ApiService, apiErrorMessage } from './api.service';
import { AuthService } from './auth.service';
import { InventoryBalance, Product, StockReservation, Warehouse } from './models';

type StockAction = 'receive' | 'issue' | 'adjust' | 'transfer' | 'reserve';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="page-heading">
      <div><p class="eyebrow">INVENTORY OPERATIONS</p><h1>Inventory<span class="heading-dot">.</span></h1><p class="subtitle">Move, adjust, and reserve stock across your warehouses.</p></div>
    </div>
    @if (error) { <div class="alert alert-error">{{ error }}</div> }
    @if (success) { <div class="alert alert-success">{{ success }}</div> }

    <div class="inventory-layout">
      @if (canOperateInventory) {
      <section class="panel operation-panel">
        <div class="panel-heading"><div><h2>Stock operation</h2><p>Choose an action and enter the details</p></div></div>
        <div class="tabs" role="tablist" aria-label="Stock action">
          @for (item of actions; track item.id) {
            @if (item.id !== 'adjust' || auth.hasAnyRole('Super Admin', 'Inventory Manager')) {
              <button type="button" class="tab" [class.selected]="action === item.id" (click)="setAction(item.id)">{{ item.label }}</button>
            }
          }
        </div>
        <form class="operation-form" (ngSubmit)="submit()">
          <label>Product<select name="product" required [(ngModel)]="productId"><option value="">Select a product</option>@for (product of products; track product.id) { <option [value]="product.id">{{ product.name }} · {{ product.sku }}</option> }</select></label>
          @if (action !== 'transfer') {
            <label>Warehouse<select name="warehouse" required [(ngModel)]="warehouseId"><option value="">Select a warehouse</option>@for (warehouse of warehouses; track warehouse.id) { <option [value]="warehouse.id">{{ warehouse.name }} ({{ warehouse.code }})</option> }</select></label>
          } @else {
            <div class="form-row">
              <label>From warehouse<select name="source" required [(ngModel)]="sourceWarehouseId"><option value="">Select source</option>@for (warehouse of warehouses; track warehouse.id) { <option [value]="warehouse.id">{{ warehouse.name }}</option> }</select></label>
              <label>To warehouse<select name="destination" required [(ngModel)]="destinationWarehouseId"><option value="">Select destination</option>@for (warehouse of warehouses; track warehouse.id) { <option [value]="warehouse.id">{{ warehouse.name }}</option> }</select></label>
            </div>
          }
          @if (action === 'adjust') {
            <label>Adjustment quantity<input name="adjustment" type="number" step="0.01" required [(ngModel)]="adjustment" /><small class="field-help">Use a positive value to add stock or a negative value to remove stock.</small></label>
            <label>Reason<input name="reason" required maxlength="500" [(ngModel)]="reason" placeholder="Explain why the stock is changing" /></label>
          } @else {
            <label>Quantity<input name="quantity" type="number" min="0.01" step="0.01" required [(ngModel)]="quantity" /></label>
          }
          @if (action === 'transfer' || action === 'reserve') {
            <label>Reference<input name="reference" required maxlength="200" [(ngModel)]="reference" placeholder="e.g. PO-2026-014" /></label>
          }
          @if (action === 'reserve') { <label>Expires at <span class="optional">(optional)</span><input name="expiresAt" type="datetime-local" [(ngModel)]="expiresAt" /></label> }
          @if (!products.length || !warehouses.length) {
            <div class="inline-note">Add at least one product and warehouse before recording inventory.</div>
          }
          <button class="button button-primary full-button" [disabled]="saving || !products.length || !warehouses.length">{{ saving ? 'Processing…' : actionLabel }}</button>
        </form>
      </section>
      } @else {
        <section class="panel read-only-note"><strong>Read-only access</strong><span>Your role can review inventory but cannot perform stock operations.</span></section>
      }

      <section class="panel stock-panel">
        <div class="panel-heading"><div><h2>Current stock</h2><p>Available quantities by location</p></div><a class="text-link" routerLink="/reports">Full report →</a></div>
        @if (loading) { <div class="loading-card">Loading stock balances…</div> }
        @else if (loadError) { <div class="empty-state">Current stock could not be loaded. Check the API connection and try again.</div> }
        @else if (balances.length) {
          <div class="table-wrap">
            <table><thead><tr><th>PRODUCT</th><th>WAREHOUSE</th><th>ON HAND</th><th>RESERVED</th><th>AVAILABLE</th></tr></thead><tbody>
              @for (row of balances; track row.productId + row.warehouseId) {
                <tr><td><strong>{{ productName(row.productId) }}</strong><small class="cell-sub">{{ sku(row.productId) }}</small></td><td>{{ warehouseName(row.warehouseId) }}</td><td>{{ row.quantityOnHand | number:'1.0-2' }}</td><td>{{ row.quantityReserved | number:'1.0-2' }}</td><td><span class="quantity-available" [class.text-danger]="row.availableQuantity <= 5">{{ row.availableQuantity | number:'1.0-2' }}</span></td></tr>
              }
            </tbody></table>
          </div>
        } @else { <div class="empty-state">No stock recorded yet. Use a receive operation to add inventory.</div> }
      </section>
    </div>

    <section class="panel reservations-panel">
      <div class="panel-heading"><div><h2>Stock reservations</h2><p>Release active reservations when they are no longer needed</p></div><span class="count-pill">{{ activeReservations.length }} active</span></div>
      @if (loading) { <div class="loading-card">Loading reservations…</div> }
      @else if (loadError) { <div class="empty-state compact">Reservations could not be loaded.</div> }
      @else if (activeReservations.length) {
        <div class="table-wrap"><table><thead><tr><th>PRODUCT</th><th>WAREHOUSE</th><th>REFERENCE</th><th>QUANTITY</th><th>RESERVED</th>@if (canOperateInventory) { <th></th> }</tr></thead><tbody>
          @for (reservation of activeReservations; track reservation.id) {
            <tr><td><strong>{{ productName(reservation.productId) }}</strong></td><td>{{ warehouseName(reservation.warehouseId) }}</td><td>{{ reservation.reference }}</td><td>{{ reservation.quantity | number:'1.0-2' }}</td><td class="muted">{{ reservation.reservedAt | date:'MMM d, y' }}</td>@if (canOperateInventory) { <td><button class="button button-secondary button-small" (click)="release(reservation)">Release</button></td> }</tr>
          }
        </tbody></table></div>
      } @else { <div class="empty-state compact">No active reservations.</div> }
    </section>
  `
})
export class InventoryComponent implements OnInit {
  private readonly api = inject(ApiService);
  protected readonly auth = inject(AuthService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly route = inject(ActivatedRoute);
  readonly actions: { id: StockAction; label: string }[] = [
    { id: 'receive', label: 'Receive' },
    { id: 'issue', label: 'Issue' },
    { id: 'adjust', label: 'Adjust' },
    { id: 'transfer', label: 'Transfer' },
    { id: 'reserve', label: 'Reserve' }
  ];
  action: StockAction = 'receive';
  products: Product[] = [];
  warehouses: Warehouse[] = [];
  balances: InventoryBalance[] = [];
  reservations: StockReservation[] = [];
  productId = '';
  warehouseId = '';
  sourceWarehouseId = '';
  destinationWarehouseId = '';
  quantity = 1;
  adjustment = 1;
  reason = '';
  reference = '';
  expiresAt = '';
  loading = true;
  saving = false;
  error = '';
  loadError = '';
  success = '';

  get activeReservations(): StockReservation[] {
    return this.reservations.filter(item => !item.isReleased);
  }

  get canOperateInventory(): boolean {
    return this.auth.hasAnyRole('Super Admin', 'Inventory Manager', 'Warehouse Operator');
  }

  get actionLabel(): string {
    return ({ receive: 'Receive stock', issue: 'Issue stock', adjust: 'Apply adjustment', transfer: 'Transfer stock', reserve: 'Reserve stock' } as Record<StockAction, string>)[this.action];
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      const requested = params.get('action');
      if (this.actions.some(item => item.id === requested) &&
          (requested !== 'adjust' || this.auth.hasAnyRole('Super Admin', 'Inventory Manager'))) {
        this.action = requested as StockAction;
      }
    });
    this.load();
  }

  setAction(action: StockAction): void {
    this.action = action;
    this.error = '';
    this.success = '';
  }

  submit(): void {
    this.error = '';
    this.success = '';
    let request: Observable<unknown>;
    switch (this.action) {
      case 'receive':
        request = this.api.receiveStock({ productId: this.productId, warehouseId: this.warehouseId, quantity: this.quantity });
        break;
      case 'issue':
        request = this.api.issueStock({ productId: this.productId, warehouseId: this.warehouseId, quantity: this.quantity });
        break;
      case 'adjust':
        request = this.api.adjustStock({ productId: this.productId, warehouseId: this.warehouseId, adjustment: this.adjustment, reason: this.reason });
        break;
      case 'transfer':
        request = this.api.transferStock({
          productId: this.productId,
          sourceWarehouseId: this.sourceWarehouseId,
          destinationWarehouseId: this.destinationWarehouseId,
          quantity: this.quantity,
          reference: this.reference
        });
        break;
      case 'reserve':
        request = this.api.reserveStock({
          productId: this.productId,
          warehouseId: this.warehouseId,
          quantity: this.quantity,
          reference: this.reference,
          expiresAt: this.expiresAt ? new Date(this.expiresAt).toISOString() : null
        });
        break;
    }

    this.saving = true;
    request.subscribe({
      next: () => {
        this.saving = false;
        this.success = `${this.actionLabel} completed successfully.`;
        this.quantity = 1;
        this.adjustment = 1;
        this.reason = '';
        this.reference = '';
        this.expiresAt = '';
        this.changeDetector.markForCheck();
        this.load();
      },
      error: error => {
        this.error = apiErrorMessage(error);
        this.saving = false;
        this.changeDetector.markForCheck();
      }
    });
  }

  release(reservation: StockReservation): void {
    if (!window.confirm(`Release ${reservation.quantity} units reserved for "${reservation.reference}"?`)) return;
    this.api.releaseReservation(reservation.id).subscribe({
      next: () => {
        this.success = 'Reservation released.';
        this.changeDetector.markForCheck();
        this.load();
      },
      error: error => {
        this.error = apiErrorMessage(error);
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

  private load(): void {
    this.loading = true;
    this.loadError = '';
    forkJoin({
      products: this.api.products(),
      warehouses: this.api.warehouses(),
      balances: this.api.stock(),
      reservations: this.api.reservations()
    }).subscribe({
      next: result => {
        this.products = result.products;
        this.warehouses = result.warehouses;
        this.balances = result.balances;
        this.reservations = result.reservations;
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
}
