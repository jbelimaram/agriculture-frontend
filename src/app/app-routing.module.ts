import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './services/auth.guards';
import { FarmSetupGuard } from './services/farm-setup.guards';
import { DashboardGuard } from './services/dashboard.guards';

const routes: Routes = [
  {
    path: '',
    redirectTo: 'accueil',  
    pathMatch: 'full'
  },
  {
    path: 'accueil',  
    loadChildren: () => import('./pages/accueil/accueil.module').then(m => m.AccueilPageModule)
  },
  {
    path: 'login',
    loadChildren: () => import('./pages/login/login.module').then(m => m.LoginPageModule)
  },
  {
    path: 'register',
    loadChildren: () => import('./pages/register/register.module').then(m => m.RegisterPageModule)
  },
  {
    path: 'demo',
    loadChildren: () => import('./pages/demo/demo.module').then(m => m.DemoPageModule)
  },
  {
    path: 'farm-setup',
    loadChildren: () => import('./pages/farm-setup/farm-setup.module').then(m => m.FarmSetupPageModule),
    canActivate: [AuthGuard, FarmSetupGuard]
  },
  {
    path: 'dashboard',
    loadChildren: () => import('./pages/dashboard/dashboard.module').then(m => m.DashboardPageModule),
    canActivate: [AuthGuard, DashboardGuard]
  },
  {
    path: 'irrigation',
    loadChildren: () => import('./pages/irrigation/irrigation.module').then(m => m.IrrigationPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'diseases',
    loadChildren: () => import('./pages/diseases/diseases.module').then(m => m.DiseasesPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'forum',
    loadChildren: () => import('./pages/forum/forum.module').then(m => m.ForumPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'history',
    loadChildren: () => import('./pages/history/history.module').then(m => m.HistoryPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'rendement',
    loadChildren: () => import('./pages/rendement/rendement.module').then(m => m.RendementPageModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'admin',
    loadChildren: () => import('./pages/admin/admin.module').then( m => m.AdminPageModule)
  },
  {
    path: '**',
    redirectTo: 'accueil'  
  }
];

@NgModule({
  imports: [
    RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })
  ],
  exports: [RouterModule]
})
export class AppRoutingModule {}