import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { ApiService, apiErrorMessage } from './api.service';
import { AuditEntry } from './models';

@Component({
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="page-heading">
      <div><p class="eyebrow">ACTIVITY</p><h1>Audit log<span class="heading-dot">.</span></h1><p class="subtitle">A chronological record of changes made through SmartStock.</p></div>
      <button class="button button-secondary" (click)="load()">↻ <span>Refresh</span></button>
    </div>
    @if (error) { <div class="alert alert-error">{{ error }}</div> }
    <section class="panel">
      <div class="panel-heading panel-heading-alone"><div><h2>Recent changes</h2><p>Showing the latest {{ entries.length }} records</p></div></div>
      @if (loading) { <div class="loading-card">Loading audit history…</div> }
      @else if (error) { <div class="empty-state">Audit history could not be loaded. Check the API connection and try again.</div> }
      @else if (entries.length) {
        <div class="table-wrap"><table><thead><tr><th>TIME</th><th>ACTION</th><th>ENTITY</th><th>RECORD ID</th><th>ACTOR</th><th>DETAILS</th></tr></thead><tbody>
          @for (entry of entries; track entry.id) {
            <tr><td class="muted">{{ entry.timestamp | date:'MMM d, y · h:mm a' }}</td><td><span class="badge" [class.badge-green]="entry.action === 'Added'" [class.badge-blue]="entry.action === 'Modified'">{{ entry.action }}</span></td><td><strong>{{ entry.entityName }}</strong></td><td class="code-cell">{{ entry.entityId || '—' }}</td><td>{{ entry.actor || 'System' }}</td><td class="muted">{{ entry.details || '—' }}</td></tr>
          }
        </tbody></table></div>
      } @else { <div class="empty-state">No audit records have been created yet.</div> }
    </section>
  `
})
export class AuditComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  entries: AuditEntry[] = [];
  loading = true;
  error = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.api.auditLogs().subscribe({
      next: rows => {
        this.entries = rows;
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
}
