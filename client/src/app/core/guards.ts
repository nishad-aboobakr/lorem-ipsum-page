import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { AuthDialogService } from './auth-dialog.service';

export const authGuard: CanActivateFn = async (_route, state) => {
  const user = await inject(AuthService).load();
  if (user) return true;
  inject(AuthDialogService).open('signin', state.url);
  return inject(Router).parseUrl('/');
};

export const adminGuard: CanActivateFn = async (_route, state) => {
  const user = await inject(AuthService).load();
  if (user?.role === 'admin') return true;
  if (!user) inject(AuthDialogService).open('signin', state.url);
  return inject(Router).parseUrl('/');
};
