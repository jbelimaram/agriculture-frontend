import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-auth-callback',
  template: `
    <ion-content class="ion-padding">
      <div style="display: flex; justify-content: center; align-items: center; height: 100%; flex-direction: column;">
        <ion-spinner name="crescent" style="width: 50px; height: 50px; color: #2E7D32;"></ion-spinner>
        <p style="margin-top: 20px; color: #2E7D32; font-weight: 500;">
          {{ redirectMessage }}
        </p>
      </div>
    </ion-content>
  `,
  styles: [`
    :host {
      display: block;
      height: 100%;
    }
  `],
  standalone: true,
  imports: [IonicModule, CommonModule, TranslateModule]
})
export class AuthCallbackComponent implements OnInit {
  redirectMessage: string = 'Redirection en cours...';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private translate: TranslateService
  ) {}

  ngOnInit() {
    // ✅ Récupérer la traduction selon la langue courante
    const currentLang = this.translate.currentLang || 'fr';
    this.redirectMessage = currentLang === 'fr' 
      ? 'Redirection en cours...' 
      : 'جاري إعادة التوجيه...';

    console.log('🔄 AuthCallbackComponent - Traitement de la réponse Google');
    
    this.route.queryParams.subscribe({
      next: (params) => {
        const token = params['token'];
        const error = params['error'];
        
        if (error) {
          console.error('❌ Erreur auth:', error);
          this.router.navigate(['/login'], { 
            queryParams: { error: 'google_auth_failed' }
          });
          return;
        }
        
        if (!token) {
          console.error('❌ Pas de token reçu');
          this.router.navigate(['/login'], { 
            queryParams: { error: 'no_token' }
          });
          return;
        }
        
        try {
          const user = this.authService.handleToken(token);
          console.log('✅ Utilisateur connecté via Google:', user);
          
          if (user.hasFarm) {
            this.router.navigate(['/dashboard']);
          } else {
            this.router.navigate(['/farm-setup']);
          }
        } catch (e) {
          console.error('❌ Erreur traitement token:', e);
          this.router.navigate(['/login'], { 
            queryParams: { error: 'invalid_token' }
          });
        }
      },
      error: (err) => {
        console.error('❌ Erreur route:', err);
        this.router.navigate(['/login']);
      }
    });
  }
}