import { Routes } from '@angular/router';
import { Landing } from './pages/landing/landing';
import { authGuard, adminGuard } from './core/guards';

export const routes: Routes = [
  { path: '', component: Landing, title: 'copycat.video · See exactly how AI reels are made' },
  {
    path: 'guides',
    pathMatch: 'full',
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
    title: 'Reel guides · copycat.video',
  },
  {
    path: 'guides/:slug',
    loadComponent: () => import('./pages/guide/guide').then((m) => m.GuidePage),
    title: 'Guide · copycat.video',
  },
  {
    path: 'saved',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/saved/saved').then((m) => m.Saved),
    title: 'Saved guides · copycat.video',
  },
  {
    path: 'account',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/account/account').then((m) => m.Account),
    title: 'Your account · copycat.video',
  },
  {
    path: 'join',
    loadComponent: () => import('./pages/join/join').then((m) => m.Join),
    title: 'Join · copycat.video',
  },
  {
    path: 'reset-password',
    loadComponent: () => import('./pages/reset/reset').then((m) => m.ResetPassword),
    title: 'Set a new password · copycat.video',
  },
  {
    path: 'verify-email',
    loadComponent: () => import('./pages/verify/verify').then((m) => m.VerifyEmail),
    title: 'Confirm your email · copycat.video',
  },
  {
    path: 'privacy',
    loadComponent: () => import('./pages/legal/legal').then((m) => m.Legal),
    data: { doc: 'privacy' },
    title: 'Privacy policy · copycat.video',
  },
  {
    path: 'terms',
    loadComponent: () => import('./pages/legal/legal').then((m) => m.Legal),
    data: { doc: 'terms' },
    title: 'Terms of service · copycat.video',
  },
  {
    path: 'refunds',
    loadComponent: () => import('./pages/legal/legal').then((m) => m.Legal),
    data: { doc: 'refunds' },
    title: 'Refund policy · copycat.video',
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadChildren: () => import('./admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  { path: '**', redirectTo: '' },
];
