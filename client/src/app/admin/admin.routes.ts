import { Routes } from '@angular/router';
import { AdminShell } from './admin-shell';
import { AdminOverview } from './overview';
import { AdminGuides } from './guides-list';
import { GuideEditor } from './guide-editor';
import { AdminCategories } from './categories';
import { AdminMembers } from './members';
import { AdminPlans } from './plans';
import { AdminPayments } from './payments';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminShell,
    children: [
      { path: '', component: AdminOverview, title: 'Admin · copycat.video' },
      { path: 'guides', component: AdminGuides, title: 'Guides · Admin · copycat.video' },
      { path: 'guides/new', component: GuideEditor, title: 'New guide · Admin · copycat.video' },
      { path: 'guides/:id', component: GuideEditor, title: 'Edit guide · Admin · copycat.video' },
      { path: 'categories', component: AdminCategories, title: 'Categories · Admin · copycat.video' },
      { path: 'members', component: AdminMembers, title: 'Members · Admin · copycat.video' },
      { path: 'plans', component: AdminPlans, title: 'Plans · Admin · copycat.video' },
      { path: 'payments', component: AdminPayments, title: 'Payments · Admin · copycat.video' },
    ],
  },
];
