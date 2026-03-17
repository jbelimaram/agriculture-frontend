import { Component } from '@angular/core';
import { Platform } from '@ionic/angular';
// IMPORTANT: Ne pas importer TranslationService si on ne l'utilise pas

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone:false
})
export class AppComponent {
  
  constructor(private platform: Platform) {
    this.initializeApp();
  }

  initializeApp() {
    this.platform.ready().then(() => {
      console.log('✅ Application initialisée');
      // Le service de traduction s'initialise tout seul dans son constructeur
      // Donc on n'a pas besoin de l'appeler ici
    });
  }
}