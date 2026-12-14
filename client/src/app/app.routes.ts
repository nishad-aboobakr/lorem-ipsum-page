import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { authGuard, adminGuard } from './core/guards';

export const routes: Routes = [
  { path: '', component: Home, title: 'copycat.in · AI-edited reel guides' },
  {
    path: 'account',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/account/account').then((m) => m.Account),
    title: 'Your account · copycat.in',
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadChildren: () => import('./admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  { path: '**', redirectTo: '' },
];
