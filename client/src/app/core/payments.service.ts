import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from './config';
import { User } from './models';

export interface Plan {
  id: string;
  name: string;
  description: string;
  /** In paise: ₹1 = 100. */
  amount: number;
  currency: string;
  durationDays: number;
}

export interface PlansInfo {
  open: boolean;
  keyId: string | null;
  plans: Plan[];
}

export interface CheckoutOrder {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  planName: string;
  prefill: { name: string; email: string };
}

export interface CheckoutResult {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

/** "1 month", "3 months", "1 year" or "45 days". */
export function planLength(days: number): string {
  if (days % 365 === 0) return days === 365 ? '1 year' : `${days / 365} years`;
  if (days % 30 === 0) return days === 30 ? '1 month' : `${days / 30} months`;
  return days === 1 ? '1 day' : `${days} days`;
}

/** ₹499 or ₹499.50 from paise. */
export function price(amount: number, currency = 'INR'): string {
  const value = amount / 100;
  const digits = Number.isInteger(value) ? 0 : 2;
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
}

const CHECKOUT_JS = 'https://checkout.razorpay.com/v1/checkout.js';

@Injectable({ providedIn: 'root' })
export class PaymentsService {
  private http = inject(HttpClient);
  private script: Promise<void> | null = null;

  plans(): Promise<PlansInfo> {
    return firstValueFrom(this.http.get<PlansInfo>(`${API_BASE}/api/plans`));
  }

  createOrder(planId: string): Promise<CheckoutOrder> {
    return firstValueFrom(this.http.post<CheckoutOrder>(`${API_BASE}/api/payments/order`, { planId }));
  }

  async verify(result: CheckoutResult): Promise<User> {
    return (await firstValueFrom(this.http.post<{ user: User }>(`${API_BASE}/api/payments/verify`, result))).user;
  }

  /** Razorpay asks that Checkout is loaded from its own address, never a copy. */
  loadCheckout(): Promise<void> {
    if ((window as unknown as { Razorpay?: unknown }).Razorpay) return Promise.resolve();
    if (!this.script) {
      this.script = new Promise<void>((resolve, reject) => {
        const el = document.createElement('script');
        el.src = CHECKOUT_JS;
        el.async = true;
        el.onload = () => resolve();
        el.onerror = () => {
          this.script = null;
          el.remove();
          reject(new Error('checkout_load_failed'));
        };
        document.head.appendChild(el);
      });
    }
    return this.script;
  }

  /** Instagram's and Facebook's in-app browsers can't show Checkout's popup, so they pay by redirect. */
  inAppBrowser(): boolean {
    return /Instagram|FBAN|FBAV|FB_IAB/i.test(navigator.userAgent || '');
  }

  redirectUrl(): string {
    return `${API_BASE}/api/payments/redirect`;
  }
}
