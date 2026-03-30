// src/app/pages/accueil/accueil.page.ts
import { Component } from '@angular/core';
import { TranslationService } from '../../services/translation.service';

@Component({
  selector: 'app-accueil',
  templateUrl: './accueil.page.html',
  styleUrls: ['./accueil.page.scss'],
  standalone: false
})
export class AccueilPage {
  currentLang: string = 'fr';

  constructor(
    private translationService: TranslationService
  ) {
    this.currentLang = this.translationService.getCurrentLang();
    console.log('✅ Page Accueil chargée, langue:', this.currentLang);
  }

  changeLanguage(lang: string) {
    this.translationService.switchLanguage(lang);
    this.currentLang = lang;
  }

  getCurrentLang(): string {
    return this.currentLang;
  }
}