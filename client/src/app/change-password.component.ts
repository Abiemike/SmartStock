import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { apiErrorMessage } from './api.service';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <main class="auth-page">
      <section class="auth-card">
        <a class="auth-brand"><span class="brand-mark">S</span><strong>smart<span>stock</span></strong></a>
        <p class="eyebrow">SECURE YOUR ACCOUNT</p>
        <h1>Change password<span class="heading-dot">.</span></h1>
        @if (auth.user()?.mustChangePassword) {
          <p class="auth-subtitle">Your Super Admin provided a temporary password. Set a new password to continue.</p>
        } @else {
          <p class="auth-subtitle">Choose a strong password for your account.</p>
        }
        @if (error) { <div class="alert alert-error">{{ error }}</div> }
        <form (ngSubmit)="submit()">
          <label>Current password<input name="currentPassword" type="password" autocomplete="current-password" required [(ngModel)]="currentPassword" /></label>
          <label>New password<input name="newPassword" type="password" autocomplete="new-password" minlength="12" required [(ngModel)]="newPassword" /><small class="field-help">At least 12 characters with uppercase, lowercase, a number, and a symbol.</small></label>
          <label>Confirm new password<input name="confirmPassword" type="password" autocomplete="new-password" required [(ngModel)]="confirmPassword" /></label>
          <button class="button button-primary full-button" [disabled]="loading">{{ loading ? 'Updating…' : 'Update password' }}</button>
        </form>
      </section>
      <footer>SmartStock <span>·</span> Secure inventory management</footer>
    </main>
  `
})
export class ChangePasswordComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly changeDetector = inject(ChangeDetectorRef);
  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  error = '';
  loading = false;

  submit(): void {
    this.error = '';
    if (this.newPassword !== this.confirmPassword) {
      this.error = 'The new password and confirmation do not match.';
      return;
    }

    this.loading = true;
    this.auth.changePassword(this.currentPassword, this.newPassword).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigateByUrl('/');
      },
      error: error => {
        this.error = apiErrorMessage(error);
        this.loading = false;
        this.changeDetector.markForCheck();
      }
    });
  }
}
