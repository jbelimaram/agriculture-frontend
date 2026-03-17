// src/app/app.module.ts
import { NgModule, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouteReuseStrategy } from '@angular/router';
import { HttpClientModule, HttpClient } from '@angular/common/http';
import { IonicModule, IonicRouteStrategy } from '@ionic/angular';

import { TranslateModule, TranslateLoader } from '@ngx-translate/core';
import { TranslateHttpLoader } from '@ngx-translate/http-loader';

import { AngularFireModule } from '@angular/fire/compat';
import { AngularFireAuthModule } from '@angular/fire/compat/auth';
import { environment } from '../environments/environment';

// ===== IMPORTATION DU CHATBOT MODULE (MAINTENANT AU BON ENDROIT) =====
import { ChatbotModalModule } from './components/chatbot-modal/chatbot-modal.module';

import { AppComponent } from './app.component';
import { AppRoutingModule } from './app-routing.module';

export function HttpLoaderFactory(http: HttpClient) {
  return new TranslateHttpLoader(http, './assets/i18n/', '.json');
}

@NgModule({
  declarations: [AppComponent],
  imports: [
    BrowserModule,
    HttpClientModule,
    IonicModule.forRoot(),
    AppRoutingModule,
    
    // ===== TRANSLATE MODULE =====
    TranslateModule.forRoot({
      loader: {
        provide: TranslateLoader,
        useFactory: HttpLoaderFactory,
        deps: [HttpClient]
      }
    }),
    
    // ===== FIREBASE =====
    AngularFireModule.initializeApp(environment.firebase),
    AngularFireAuthModule,
    
    // ===== CHATBOT MODULE (MAINTENANT ICI) =====
    // Ce module sera disponible dans TOUTES les pages
    ChatbotModalModule
  ],
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy }
  ],
  bootstrap: [AppComponent],
  // ===== AJOUTER CUSTOM_ELEMENTS_SCHEMA POUR IONIC =====
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class AppModule {}