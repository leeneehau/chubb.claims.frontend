import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from './core/auth.service';
import { ClaimsApiService } from './core/claims-api.service';
import { ClaimDetail, ClaimListItem, ClaimStatus, DashboardSummary, UserDto } from './core/models';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './app.component.html'
})
export class AppComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly api = inject(ClaimsApiService);
  private readonly fb = inject(FormBuilder);
  readonly user = this.auth.user;
  readonly claims = signal<ClaimListItem[]>([]);
  readonly summary = signal<DashboardSummary | null>(null);
  readonly officers = signal<UserDto[]>([]);
  readonly selectedClaim = signal<ClaimDetail | null>(null);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly showClaimForm = signal(false);
  readonly actionMode = signal<'request' | 'respond' | 'decision' | 'assign' | null>(null);
  readonly filter = signal('');
  readonly isStaff = computed(() => this.user()?.role === 'ClaimsOfficer' || this.user()?.role === 'Manager');
  readonly pendingCount = computed(() => this.claims().filter(c => !['Approved', 'Rejected'].includes(c.status)).length);
  readonly approvedCount = computed(() => this.claims().filter(c => c.status === 'Approved').length);

  readonly loginForm = this.fb.group({
    email: ['claimant@demo.com', [Validators.required, Validators.email]],
    password: ['Passw0rd!', Validators.required]
  });

  readonly claimForm = this.fb.group({
    claimType: ['Motor', Validators.required],
    policyNumber: ['', [Validators.required, Validators.maxLength(40)]],
    market: ['Malaysia', Validators.required],
    incidentDate: ['', Validators.required],
    incidentLocation: ['', [Validators.required, Validators.maxLength(160)]],
    description: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(2000)]],
    estimatedLoss: [0, [Validators.required, Validators.min(0.01)]]
  });

  readonly actionForm = this.fb.group({
    requestText: ['', [Validators.minLength(5), Validators.maxLength(1500)]],
    responseText: ['', [Validators.minLength(2), Validators.maxLength(2000)]],
    decision: ['Approved'],
    settlementAmount: [0],
    notes: ['', Validators.maxLength(1500)],
    assignedToUserId: ['']
  });

  ngOnInit(): void {
    if (!this.auth.token) return;
    this.loading.set(true);
    this.auth.restore().subscribe({
      next: () => this.refresh(),
      error: () => { this.auth.logout(); this.loading.set(false); }
    });
  }

  login(): void {
    this.clearMessages();
    if (this.loginForm.invalid) { this.loginForm.markAllAsTouched(); return; }
    this.busy.set(true);
    const value = this.loginForm.getRawValue();
    this.auth.login(value.email ?? '', value.password ?? '').subscribe({
      next: () => { this.busy.set(false); this.refresh(); },
      error: error => { this.busy.set(false); this.error.set(this.errorMessage(error)); }
    });
  }

  loginAs(role: 'claimant' | 'officer' | 'manager'): void {
    const credentials = {
      claimant: ['claimant@demo.com', 'Passw0rd!'],
      officer: ['officer@demo.com', 'Passw0rd!'],
      manager: ['manager@demo.com', 'Passw0rd!']
    }[role];
    this.loginForm.patchValue({ email: credentials[0], password: credentials[1] });
  }

  logout(): void {
    this.auth.logout();
    this.claims.set([]);
    this.summary.set(null);
    this.selectedClaim.set(null);
    this.showClaimForm.set(false);
    this.actionMode.set(null);
    this.clearMessages();
  }

  refresh(): void {
    const current = this.user();
    if (!current) return;
    this.loading.set(true);
    this.error.set('');
    if (current.role === 'Claimant') {
      this.api.myClaims().subscribe({
        next: rows => { this.claims.set(rows); this.loading.set(false); },
        error: error => { this.loading.set(false); this.error.set(this.errorMessage(error)); }
      });
    } else {
      this.api.staffClaims(this.filter() || undefined).subscribe({
        next: rows => { this.claims.set(rows); this.loading.set(false); },
        error: error => { this.loading.set(false); this.error.set(this.errorMessage(error)); }
      });
      this.api.dashboard().subscribe({
        next: data => this.summary.set(data),
        error: error => this.error.set(this.errorMessage(error))
      });
      this.api.claimsOfficers().subscribe({
        next: users => this.officers.set(users),
        error: error => this.error.set(this.errorMessage(error))
      });
    }
  }

  onFilterChange(event: Event): void {
    this.filter.set((event.target as HTMLSelectElement).value);
    this.refresh();
  }

  openClaim(id: string): void {
    this.clearMessages();
    this.loading.set(true);
    this.api.detail(id).subscribe({
      next: claim => { this.selectedClaim.set(claim); this.loading.set(false); },
      error: error => { this.loading.set(false); this.error.set(this.errorMessage(error)); }
    });
  }

  closeDetail(): void {
    this.selectedClaim.set(null);
    this.actionMode.set(null);
  }

  submitClaim(): void {
    this.clearMessages();
    if (this.claimForm.invalid) { this.claimForm.markAllAsTouched(); return; }
    const value = this.claimForm.getRawValue();
    this.busy.set(true);
    this.api.create({
      claimType: value.claimType as 'Motor' | 'Property',
      policyNumber: value.policyNumber ?? '', market: value.market ?? 'Malaysia',
      incidentDate: value.incidentDate ?? '', incidentLocation: value.incidentLocation ?? '',
      description: value.description ?? '', estimatedLoss: Number(value.estimatedLoss)
    }).subscribe({
      next: created => {
        this.busy.set(false); this.showClaimForm.set(false); this.claimForm.reset({ claimType: 'Motor', policyNumber: '', market: 'Malaysia', incidentDate: '', incidentLocation: '', description: '', estimatedLoss: 0 });
        this.success.set(`Claim ${created.claimNumber} submitted successfully.`); this.refresh(); this.openClaim(created.id);
      },
      error: error => { this.busy.set(false); this.error.set(this.errorMessage(error)); }
    });
  }

  assignToMe(): void {
    const claim = this.selectedClaim();
    if (!claim) return;
    this.runAction(this.api.assignToMe(claim.id), 'Claim assigned to you.');
  }

  startAction(mode: 'request' | 'respond' | 'decision' | 'assign'): void {
    this.actionForm.reset({ requestText: '', responseText: '', decision: 'Approved', settlementAmount: this.selectedClaim()?.estimatedLoss ?? 0, notes: '', assignedToUserId: this.officers()[0]?.id ?? '' });
    this.actionMode.set(mode);
  }

  submitAction(): void {
    const claim = this.selectedClaim();
    const mode = this.actionMode();
    if (!claim || !mode) return;
    const value = this.actionForm.getRawValue();
    if (mode === 'request') {
      if (!value.requestText || value.requestText.trim().length < 5) { this.error.set('Please enter a clear information request.'); return; }
      this.runAction(this.api.requestInformation(claim.id, value.requestText), 'Information request sent to claimant.');
    } else if (mode === 'assign') {
      if (!value.assignedToUserId) { this.error.set('Please select a claims officer.'); return; }
      this.runAction(this.api.assignToOfficer(claim.id, value.assignedToUserId), 'Claim assigned to the selected officer.');
    } else if (mode === 'respond') {
      if (!value.responseText || value.responseText.trim().length < 2) { this.error.set('Please provide the requested information.'); return; }
      this.runAction(this.api.respondInformation(claim.id, value.responseText), 'Additional information submitted.');
    } else {
      const decision = value.decision === 'Rejected' ? 'Rejected' : 'Approved';
      const amount = decision === 'Approved' ? Number(value.settlementAmount) : 0;
      if (decision === 'Approved' && (amount <= 0 || amount > claim.estimatedLoss)) { this.error.set('Settlement must be greater than zero and cannot exceed the estimated loss.'); return; }
      this.runAction(this.api.decide(claim.id, decision, amount, value.notes ?? ''), `Claim ${decision.toLowerCase()}.`);
    }
  }

  private runAction(request: import('rxjs').Observable<unknown>, message: string): void {
    const id = this.selectedClaim()?.id;
    if (!id) return;
    this.busy.set(true); this.clearMessages();
    request.subscribe({
      next: () => {
        this.busy.set(false); this.actionMode.set(null); this.success.set(message); this.refresh(); this.openClaim(id);
      },
      error: error => { this.busy.set(false); this.error.set(this.errorMessage(error)); }
    });
  }

  statusClass(status: ClaimStatus): string {
    return status.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
  }

  workloadWidth(activeClaims: number): number {
    return Math.min(100, activeClaims * 12);
  }

  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.message ?? error.error?.detail;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'Cannot reach the API. Start the ASP.NET Core backend on http://localhost:5000.';
      if (error.status === 401) return 'Your session expired. Please sign in again.';
      if (error.status === 403) return 'You do not have permission to perform this action.';
      return `Request failed (${error.status}). Please try again.`;
    }
    return 'An unexpected error occurred.';
  }

  private clearMessages(): void { this.error.set(''); this.success.set(''); }
}
