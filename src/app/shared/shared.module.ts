import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';  // ← AJOUTÉ pour routerLink
import { IonicModule } from '@ionic/angular';    // ← AJOUTÉ pour les icônes et composants Ionic
import { TranslateModule } from '@ngx-translate/core';

// ===== IMPORT DES COMPOSANTS =====
import { HeaderComponent } from '../components/header/header.component';
import { FooterComponent } from '../components/footer/footer.component';

@NgModule({
  declarations: [
    HeaderComponent,   // ← DÉCLARATION UNIQUE
    FooterComponent    // ← DÉCLARATION UNIQUE
  ],
  imports: [
    CommonModule,
    RouterModule,      // ← Pour que routerLink fonctionne dans Header
    IonicModule,       // ← Pour les icônes et composants Ionic
    TranslateModule    // ← Pour les traductions
  ],
  exports: [
    TranslateModule,   // ← GARDE les exports existants
    HeaderComponent,   // ← EXPORTE Header
    FooterComponent    // ← EXPORTE Footer
  ]
})
export class SharedModule {}