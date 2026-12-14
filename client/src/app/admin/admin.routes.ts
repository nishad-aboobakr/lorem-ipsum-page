import { Routes } from '@angular/router';
import { AdminShell } from './admin-shell';
import { AdminOverview } from './overview';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminShell,
    children: [{ path: '', component: AdminOverview, title: 'Admin · copycat.in' }],
  },
];
