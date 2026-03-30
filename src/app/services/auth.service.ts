import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, firstValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://127.0.0.1:8000';

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  /**
   * Vérifie si un utilisateur existe déjà
   */
  checkUserExists(email: string): Observable<boolean> {
    return this.http.get<boolean>(`${this.apiUrl}/check-user-exists`, { params: { email } });
  }

  /**
   * Vérifie si un email est disponible (pour l'inscription)
   */
  checkEmail(email: string): Observable<{available: boolean}> {
    return this.http.get<{available: boolean}>(`${this.apiUrl}/check-email`, { params: { email } });
  }

  /**
   * Gère le token JWT reçu de Google ou autre OAuth
   */
  handleToken(token: string): any {
    try {
      // Décoder le token JWT
      const payload = JSON.parse(atob(token.split('.')[1]));
      console.log('✅ Token décodé:', payload);
      
      // Construire l'objet utilisateur (format unifié)
      const user = {
        email: payload.email || payload.sub,
        username: payload.username || payload.email?.split('@')[0] || 'Utilisateur',
        hasFarm: payload.hasFarm === true,
        role: payload.role || 'agriculteur'  // Rôle depuis le token
      };
      
      // Stocker dans sessionStorage
      sessionStorage.setItem('current_user', JSON.stringify(user));
      sessionStorage.setItem('current_user_email', user.email);
      sessionStorage.setItem('farm_configured', user.hasFarm ? 'true' : 'false');
      sessionStorage.setItem('user_role', user.role);
      
      console.log('✅ Utilisateur stocké dans sessionStorage:', user);
      return user;
    } catch (error) {
      console.error('❌ Erreur décodage token:', error);
      throw new Error('Invalid token');
    }
  }

  /**
   * Login avec email/password
   */
  async login(email: string, password: string): Promise<any> {
    try {
      const response: any = await firstValueFrom(
        this.http.post(`${this.apiUrl}/login`, { email, password })
      );
      
      if (!response.email || !response.username) {
        throw new Error('Réponse invalide du serveur');
      }

      const user = {
        email: response.email,
        username: response.username,
        hasFarm: response.hasFarm === true,
        role: response.role || 'agriculteur'  // Rôle depuis la réponse
      };

      // Stockage en sessionStorage
      sessionStorage.setItem('current_user', JSON.stringify(user));
      sessionStorage.setItem('current_user_email', email);
      sessionStorage.setItem('farm_configured', user.hasFarm ? 'true' : 'false');
      sessionStorage.setItem('user_role', user.role);

      return user;
    } catch (error) {
      console.error('Erreur login:', error);
      throw error;
    }
  }

  /**
   * Vérifie si l'utilisateur est authentifié
   */
  isAuthenticated(): boolean {
    return !!sessionStorage.getItem('current_user');
  }

  /**
   * Récupère l'utilisateur courant
   */
  getCurrentUser(): any {
    const userStr = sessionStorage.getItem('current_user');
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        // Si le rôle manque (ancienne session), on le récupère du stockage séparé
        if (!user.role) {
          user.role = sessionStorage.getItem('user_role') || 'agriculteur';
        }
        return user;
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  /**
   * Récupère le rôle de l'utilisateur
   */
  getUserRole(): string | null {
    return sessionStorage.getItem('user_role');
  }

  /**
   * Vérifie si l'utilisateur est un administrateur
   */
  isAdmin(): boolean {
    const role = this.getUserRole();
    return role === 'admin';
  }

  /**
   * Vérifie si l'utilisateur est un agriculteur
   */
  isFarmer(): boolean {
    const role = this.getUserRole();
    return role === 'agriculteur';
  }

  /**
   * Vérifie si l'utilisateur a une ferme configurée
   */
  hasFarm(): boolean {
    const farmConfigured = sessionStorage.getItem('farm_configured');
    if (farmConfigured) {
      return farmConfigured === 'true';
    }
    
    const user = this.getCurrentUser();
    return user?.hasFarm === true;
  }

  /**
   * Déconnexion
   */
  logout(): void {
    sessionStorage.clear();
    this.router.navigate(['/accueil']);
  }

  /**
   * Validation d'email
   */
  validateEmail(email: string): boolean {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  }
}