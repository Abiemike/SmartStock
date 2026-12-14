import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, apiErrorMessage } from './api.service';
import { UserRecord } from './models';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-heading">
      <div><p class="eyebrow">ADMINISTRATION</p><h1>User access<span class="heading-dot">.</span></h1><p class="subtitle">Create accounts and assign the right level of access.</p></div>
      <button class="button button-primary" (click)="openCreate()">＋ <span>Create user</span></button>
    </div>
    @if (error) { <div class="alert alert-error">{{ error }}</div> }
    @if (success) { <div class="alert alert-success">{{ success }}</div> }
    <section class="panel">
      <div class="panel-heading"><div><h2>Team accounts</h2><p>{{ users.length }} account{{ users.length === 1 ? '' : 's' }} · role changes are recorded in the audit log</p></div></div>
      @if (loading) { <div class="loading-card">Loading users…</div> }
      @else if (loadError) { <div class="empty-state">User accounts could not be loaded. Check your connection and try again.</div> }
      @else if (users.length) {
        <div class="table-wrap">
          <table><thead><tr><th>USER</th><th>ROLES</th><th>STATUS</th><th>PASSWORD</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>
            @for (user of users; track user.id) {
              <tr>
                <td><div class="product-cell"><span class="product-avatar">{{ user.displayName.charAt(0).toUpperCase() }}</span><span><strong>{{ user.displayName }}</strong><small class="cell-sub">{{ user.email }}</small></span></div></td>
                <td><div class="role-list">@for (role of user.roles; track role) { <span class="role-chip" [class.role-admin]="role === superAdminRole">{{ role }}</span> }</div></td>
                <td><span class="badge" [class.badge-green]="user.isActive" [class.badge-muted]="!user.isActive">{{ user.isActive ? 'Active' : 'Inactive' }}</span></td>
                <td>@if (user.mustChangePassword) { <span class="badge badge-amber">Change required</span> } @else { <span class="muted">Set</span> }</td>
                <td><div class="row-actions">
                  <button class="icon-button" aria-label="Edit user roles" (click)="openRoles(user)">✎</button>
                  <button class="icon-button" aria-label="Reset user password" (click)="resetPassword(user)">↻</button>
                  <button class="icon-button" [class.danger]="user.isActive" [attr.aria-label]="user.isActive ? 'Deactivate user' : 'Activate user'" (click)="toggleStatus(user)">{{ user.isActive ? '⊘' : '✓' }}</button>
                </div></td>
              </tr>
            }
          </tbody></table>
        </div>
      } @else { <div class="empty-state">No user accounts found.</div> }
    </section>

    @if (editorMode) {
      <div class="modal-backdrop" (click)="closeEditor()" (keydown.escape)="closeEditor()">
        <section class="modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          @if (editorMode === 'create') {
            <div class="modal-heading"><div><p class="eyebrow">NEW ACCOUNT</p><h2>Create a user</h2></div><button class="icon-button" aria-label="Close dialog" (click)="closeEditor()">×</button></div>
            @if (formError) { <div class="alert alert-error">{{ formError }}</div> }
            <form (ngSubmit)="createUser()">
              <label>Full name<input name="displayName" required maxlength="200" [(ngModel)]="displayName" placeholder="e.g. Alex Morgan" /></label>
              <label>Email address<input name="email" type="email" required maxlength="256" [(ngModel)]="email" placeholder="alex@company.com" /></label>
              <fieldset class="role-fieldset"><legend>Assign roles</legend>
                @for (role of roleOptions; track role) {
                  <label class="role-option"><input type="checkbox" [checked]="selectedRoles.includes(role)" (change)="toggleRole(role, $event)" /><span><strong>{{ role }}</strong><small>{{ roleDescription(role) }}</small></span></label>
                }
              </fieldset>
              <p class="form-note">A one-time temporary password will be generated. The user must change it at first sign-in.</p>
              <div class="modal-actions"><button type="button" class="button button-secondary" (click)="closeEditor()">Cancel</button><button class="button button-primary" [disabled]="saving">{{ saving ? 'Creating…' : 'Create account' }}</button></div>
            </form>
          } @else {
            <div class="modal-heading"><div><p class="eyebrow">ROLE ASSIGNMENT</p><h2>Edit user access</h2><p class="subtitle">{{ editingUser?.email }}</p></div><button class="icon-button" aria-label="Close dialog" (click)="closeEditor()">×</button></div>
            @if (formError) { <div class="alert alert-error">{{ formError }}</div> }
            <form (ngSubmit)="saveRoles()">
              <fieldset class="role-fieldset"><legend>Assigned roles</legend>
                @for (role of roleOptions; track role) {
                  <label class="role-option"><input type="checkbox" [checked]="selectedRoles.includes(role)" (change)="toggleRole(role, $event)" /><span><strong>{{ role }}</strong><small>{{ roleDescription(role) }}</small></span></label>
                }
              </fieldset>
              <div class="modal-actions"><button type="button" class="button button-secondary" (click)="closeEditor()">Cancel</button><button class="button button-primary" [disabled]="saving">{{ saving ? 'Saving…' : 'Save roles' }}</button></div>
            </form>
          }
        </section>
      </div>
    }

    @if (oneTimePassword) {
      <div class="modal-backdrop" (click)="dismissPassword()" (keydown.escape)="dismissPassword()">
        <section class="modal password-result" role="dialog" aria-modal="true" aria-labelledby="password-result-title" (click)="$event.stopPropagation()">
          <div class="modal-heading"><div><p class="eyebrow">SHOW ONCE</p><h2 id="password-result-title">Temporary password</h2></div></div>
          <p class="subtitle">Share this securely with <strong>{{ passwordFor }}</strong>. It will not be shown again, and they must change it after signing in.</p>
          <code class="temporary-password">{{ oneTimePassword }}</code>
          <div class="modal-actions"><button class="button button-primary" (click)="dismissPassword()">I’ve saved it</button></div>
        </section>
      </div>
    }
  `
})
export class UsersComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  readonly roleOptions = [
    'Super Admin',
    'Inventory Manager',
    'Warehouse Operator',
    'Read-only Auditor'
  ];
  readonly superAdminRole = 'Super Admin';
  users: UserRecord[] = [];
  loading = true;
  loadError = false;
  saving = false;
  editorMode: 'create' | 'roles' | null = null;
  editingUser: UserRecord | null = null;
  selectedRoles: string[] = [];
  displayName = '';
  email = '';
  formError = '';
  error = '';
  success = '';
  oneTimePassword = '';
  passwordFor = '';

  ngOnInit(): void {
    this.load();
  }

  openCreate(): void {
    this.displayName = '';
    this.email = '';
    this.selectedRoles = ['Warehouse Operator'];
    this.formError = '';
    this.editorMode = 'create';
  }

  openRoles(user: UserRecord): void {
    this.editingUser = user;
    this.selectedRoles = [...user.roles];
    this.formError = '';
    this.editorMode = 'roles';
  }

  closeEditor(): void {
    this.editorMode = null;
    this.editingUser = null;
  }

  toggleRole(role: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.selectedRoles = checked
      ? [...this.selectedRoles, role]
      : this.selectedRoles.filter(item => item !== role);
  }

  createUser(): void {
    if (!this.confirmSuperAdminPromotion(this.selectedRoles, [])) return;
    this.saving = true;
    this.formError = '';
    this.api.createUser({
      email: this.email.trim(),
      displayName: this.displayName.trim(),
      roles: this.selectedRoles,
      confirmSuperAdminPromotion: this.selectedRoles.includes(this.superAdminRole)
    }).subscribe({
      next: result => {
        this.saving = false;
        this.closeEditor();
        this.passwordFor = result.user.email;
        this.oneTimePassword = result.temporaryPassword;
        this.success = `Created ${result.user.displayName}. Save and share the temporary password securely.`;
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

  saveRoles(): void {
    if (!this.editingUser) return;
    if (!this.confirmSuperAdminPromotion(this.selectedRoles, this.editingUser.roles)) return;
    this.saving = true;
    this.formError = '';
    this.api.setUserRoles(this.editingUser.id, {
      roles: this.selectedRoles,
      confirmSuperAdminPromotion: this.selectedRoles.includes(this.superAdminRole)
    }).subscribe({
      next: () => {
        this.saving = false;
        this.success = `Updated roles for ${this.editingUser?.displayName}.`;
        this.closeEditor();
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

  toggleStatus(user: UserRecord): void {
    const action = user.isActive ? 'deactivate' : 'activate';
    if (!window.confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} ${user.displayName}?`)) return;
    this.api.setUserStatus(user.id, !user.isActive).subscribe({
      next: () => {
        this.success = `${user.displayName} was ${user.isActive ? 'deactivated' : 'activated'}.`;
        this.load();
      },
      error: error => {
        this.error = apiErrorMessage(error);
        this.changeDetector.markForCheck();
      }
    });
  }

  resetPassword(user: UserRecord): void {
    if (!window.confirm(`Reset the password for ${user.displayName}? Their current sessions will be invalidated.`)) return;
    this.api.resetUserPassword(user.id).subscribe({
      next: result => {
        this.passwordFor = user.email;
        this.oneTimePassword = result.temporaryPassword;
        this.success = `Password reset for ${user.displayName}. Share the temporary password securely.`;
        this.changeDetector.markForCheck();
        this.load();
      },
      error: error => {
        this.error = apiErrorMessage(error);
        this.changeDetector.markForCheck();
      }
    });
  }

  dismissPassword(): void {
    this.oneTimePassword = '';
    this.passwordFor = '';
  }

  roleDescription(role: string): string {
    return ({
      'Super Admin': 'Manage users, roles, and all inventory operations.',
      'Inventory Manager': 'Manage catalog, stock operations, reports, and audit history.',
      'Warehouse Operator': 'Receive, issue, transfer, and reserve stock.',
      'Read-only Auditor': 'View inventory, reports, and audit history.'
    } as Record<string, string>)[role] ?? '';
  }

  private confirmSuperAdminPromotion(roles: string[], currentRoles: string[]): boolean {
    const isPromotion = roles.includes(this.superAdminRole) && !currentRoles.includes(this.superAdminRole);
    return !isPromotion || window.confirm(
      'Grant Super Admin access? This role can manage every user and all system access.'
    );
  }

  private load(): void {
    this.loading = true;
    this.loadError = false;
    this.error = '';
    this.api.users().subscribe({
      next: rows => {
        this.users = rows;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: error => {
        this.error = apiErrorMessage(error);
        this.loading = false;
        this.loadError = true;
        this.changeDetector.markForCheck();
      }
    });
  }
}
