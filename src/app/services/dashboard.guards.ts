import { Injectable } from '@angular/core';
import { Router, CanActivate } from '@angular/router';
import { AuthStateService } from '../services/auth-state.service';

@Injectable({
  providedIn: 'root'
})
export class DashboardGuard implements CanActivate {
  
  constructor(
    private router: Router,
    private authState: AuthStateService
  ) {}

  canActivate(): boolean {
    const userEmail = this.authState.getCurrentUserEmail();
    
    if (!userEmail) {
      this.router.navigate(['/login']);
      return false;
    }
    
    if (!this.authState.hasFarmConfiguration()) {
      this.router.navigate(['/farm-setup']);
      return false;
    }
    
    return true;
  }
}