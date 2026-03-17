import { Injectable } from '@angular/core';
import { Router, CanActivate } from '@angular/router';
import { AuthStateService } from '../services/auth-state.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  
  constructor(
    private router: Router,
    private authState: AuthStateService
  ) {}

  canActivate(): boolean {
    const hasUser = !!this.authState.getCurrentUserEmail();
    
    if (!hasUser) {
      this.router.navigate(['/login']);
      return false;
    }
    
    return true;
  }
}