import { A11yModule } from '@angular/cdk/a11y';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, FormControl, Validators } from '@angular/forms';
import { PaymentsFacade } from '@shared-services/store/payments/payments.facade';
import { IPaymentIntent } from '@shared-services/api-service/payments-api.service';

type CheckoutPhase = 'loading' | 'ready' | 'processing' | 'load-error';

/**
 * Demo checkout overlay. Creates a payment intent for a paid course, takes a
 * (demo) card, confirms it, and emits `paid` on success. No real charge — the
 * backend `payment` feature simulates the gateway. Test cards are shown inline.
 */
@Component({
  selector: 'app-checkout-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, A11yModule],
  templateUrl: './checkout-dialog.component.html',
  styleUrl: './checkout-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutDialogComponent {
  private readonly payments = inject(PaymentsFacade);
  private readonly destroyRef = inject(DestroyRef);

  readonly courseTitle = input<string>('');
  readonly courseId = input.required<string>();
  readonly userId = input.required<string>();
  readonly organizationId = input<string | undefined>(undefined);

  /** Emitted after a successful demo payment grants access. */
  readonly paid = output<void>();
  /** Emitted when the user dismisses the checkout without paying. */
  readonly closed = output<void>();

  readonly phase = signal<CheckoutPhase>('loading');
  readonly intent = signal<IPaymentIntent | null>(null);
  readonly errorMessage = signal<string | null>(null);

  // Prefilled with the demo success card so the happy path is one click.
  readonly card = new FormControl('4242 4242 4242 4242', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(12)],
  });

  constructor() {
    this.loadIntent();
  }

  get amountLabel(): string {
    const intent = this.intent();
    if (!intent) return '';
    return `${intent.currency} ${intent.amount.toFixed(2)}`;
  }

  private loadIntent(): void {
    this.phase.set('loading');
    this.errorMessage.set(null);
    this.payments
      .createIntent(this.userId(), this.courseId(), this.organizationId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (intent) => {
          this.intent.set(intent);
          this.phase.set('ready');
        },
        error: (err) => {
          this.errorMessage.set(err?.message || 'Could not start checkout');
          this.phase.set('load-error');
        },
      });
  }

  pay(): void {
    const intent = this.intent();
    if (!intent || this.card.invalid || this.phase() === 'processing') {
      this.card.markAsTouched();
      return;
    }
    this.phase.set('processing');
    this.errorMessage.set(null);
    this.payments
      .confirm(intent.reference, this.userId(), this.card.value)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.paid.emit(),
        error: (err) => {
          // Declined or other failure: stay on the form so another card can be tried.
          this.errorMessage.set(err?.message || 'Payment could not be completed');
          this.phase.set('ready');
        },
      });
  }

  cancel(): void {
    if (this.phase() === 'processing') return;
    this.closed.emit();
  }
}
