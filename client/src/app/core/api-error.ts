import { HttpErrorResponse } from '@angular/common/http';

export function errorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return "Can't reach the server. It may be waking up, so try again in a minute.";
    const body = err.error as { error?: string } | null;
    if (body && typeof body.error === 'string') return body.error;
  }
  return 'Something went wrong. Please try again.';
}
