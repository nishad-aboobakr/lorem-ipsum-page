import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { authGuard, adminGuard } from './core/guards';

export const routes: Routes = [
  { path: '', component: Home, title: 'copycat.in · AI-edited reel guides' },
  {
    path: 'guides/:slug',
    loadComponent: () => import('./pages/guide/guide').then((m) => m.GuidePage),
    title: 'Guide · copycat.in',
  },
  {
    path: 'saved',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/saved/saved').then((m) => m.Saved),
    title: 'Saved guides · copycat.in',
  },
  {
    path: 'account',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/account/account').then((m) => m.Account),
    title: 'Your account · copycat.in',
  },
  {
    path: 'reset-password',
    loadComponent: () => import('./pages/reset/reset').then((m) => m.ResetPassword),
    title: 'Set a new password · copycat.in',
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadChildren: () => import('./admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  { path: '**', redirectTo: '' },
];
