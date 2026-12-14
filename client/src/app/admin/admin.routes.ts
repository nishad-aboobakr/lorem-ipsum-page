import { Routes } from '@angular/router';
import { AdminShell } from './admin-shell';
import { AdminOverview } from './overview';
import { AdminGuides } from './guides-list';
import { GuideEditor } from './guide-editor';
import { AdminCategories } from './categories';
import { AdminMembers } from './members';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminShell,
    children: [
      { path: '', component: AdminOverview, title: 'Admin · copycat.in' },
      { path: 'guides', component: AdminGuides, title: 'Guides · Admin · copycat.in' },
      { path: 'guides/new', component: GuideEditor, title: 'New guide · Admin · copycat.in' },
      { path: 'guides/:id', component: GuideEditor, title: 'Edit guide · Admin · copycat.in' },
      { path: 'categories', component: AdminCategories, title: 'Categories · Admin · copycat.in' },
      { path: 'members', component: AdminMembers, title: 'Members · Admin · copycat.in' },
    ],
  },
];
