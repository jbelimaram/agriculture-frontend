import { Component, ChangeDetectorRef } from '@angular/core';
import { TranslationService } from '../../services/translation.service';

@Component({
  selector: 'app-accueil',
  templateUrl: './accueil.page.html',
  styleUrls: ['./accueil.page.scss'],
  standalone: false
})
export class AccueilPage {
  
  currentLang: string = 'fr';
  
  // ===== PROPRIÉTÉS POUR LA MODALE =====
  authModalOpen: boolean = false;
  authModalTab: 'login' | 'register' = 'login';

  constructor(
    private translationService: TranslationService,
    private cdr: ChangeDetectorRef
  ) {
    this.currentLang = this.translationService.getCurrentLang();
    console.log('✅ Page Accueil chargée, langue:', this.currentLang);
  }

  changeLanguage(lang: string) {
    this.translationService.switchLanguage(lang);
    this.currentLang = lang;
    this.cdr.detectChanges();
  }

  getCurrentLang(): string {
    return this.currentLang;
  }

  // ===== MÉTHODES POUR LA MODALE =====
  openLoginModal() {
    console.log('📱 Ouverture de la modale de connexion');
    this.authModalTab = 'login';
    this.authModalOpen = true;
  }

  openRegisterModal() {
    console.log('📱 Ouverture de la modale d\'inscription');
    this.authModalTab = 'register';
    this.authModalOpen = true;
  }

  closeAuthModal() {
    console.log('📱 Fermeture de la modale');
    this.authModalOpen = false;
  }
}