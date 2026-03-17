import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthStateService {
  private currentUserSubject = new BehaviorSubject<any>(null);
  private farmConfiguredSubject = new BehaviorSubject<boolean>(false);
  
  currentUser$ = this.currentUserSubject.asObservable();
  farmConfigured$ = this.farmConfiguredSubject.asObservable();
  
  constructor() {
    this.loadInitialState();
  }
  
  private loadInitialState() {
    const userStr = localStorage.getItem('current_user');
    const userEmail = localStorage.getItem('current_user_email');
    
    if (userStr && userEmail) {
      this.currentUserSubject.next(JSON.parse(userStr));
      
      // Vérification IMMÉDIATE de la ferme
      const farmConfig = localStorage.getItem(`farm_${userEmail}`);
      this.farmConfiguredSubject.next(!!farmConfig);
    }
  }
  
  login(user: any) {
    localStorage.setItem('current_user', JSON.stringify(user));
    localStorage.setItem('current_user_email', user.email);
    this.currentUserSubject.next(user);
    
    // Vérifier la ferme
    const farmConfig = localStorage.getItem(`farm_${user.email}`);
    this.farmConfiguredSubject.next(!!farmConfig);
  }
  
  register(user: any) {
    localStorage.setItem(`user_${user.email}`, JSON.stringify(user));
    this.login(user); // Connecte automatiquement
  }
  
  configureFarm(farmData: any, userEmail: string) {
    localStorage.setItem(`farm_${userEmail}`, JSON.stringify(farmData));
    this.farmConfiguredSubject.next(true);
  }
  
  logout() {
    localStorage.removeItem('current_user');
    localStorage.removeItem('current_user_email');
    this.currentUserSubject.next(null);
    this.farmConfiguredSubject.next(false);
  }
  
  getCurrentUserEmail(): string | null {
    return localStorage.getItem('current_user_email');
  }
  
  hasFarmConfiguration(): boolean {
    const email = this.getCurrentUserEmail();
    if (!email) return false;
    return !!localStorage.getItem(`farm_${email}`);
  }
}