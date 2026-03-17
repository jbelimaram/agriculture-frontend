import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';

// ============ IMPORTS FIREBASE CORRIGÉS ============
import { AngularFireAuth } from '@angular/fire/compat/auth';
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  
  constructor(
    private router: Router,
    private alertController: AlertController,
    private afAuth: AngularFireAuth
  ) {
    console.log('🔥 AuthService initialisé');
  }

  // ============ CONNEXION GOOGLE AVEC REDIRECTION INTELLIGENTE ============
  async signInWithGoogle(): Promise<boolean> {
    console.log('🔐 Connexion Google démarrée');
    
    try {
      // Créer le provider Google
      const provider = new firebase.auth.GoogleAuthProvider();
      
      console.log('✅ Provider créé avec succès');
      
      // Ouvrir la popup Google
      const result = await this.afAuth.signInWithPopup(provider);
      
      console.log('✅ Succès!', result.user?.email);
      console.log('🆔 UID:', result.user?.uid);
      
      // Préparer les données utilisateur
      const displayName = result.user?.displayName || '';
      const nameParts = displayName.split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';
      
      const user = {
        uid: result.user?.uid,
        email: result.user?.email || '',
        displayName: displayName,
        firstName: firstName,
        lastName: lastName,
        photoURL: result.user?.photoURL,
        farmConfigured: false
      };
      
      // Sauvegarder dans localStorage
      localStorage.setItem('current_user', JSON.stringify(user));
      if (result.user?.email) {
        localStorage.setItem('current_user_email', result.user.email);
      }
      
      // ============ VÉRIFICATION INTELLIGENTE ============
      // Vérifier si l'utilisateur a DÉJÀ une ferme configurée
      const email = result.user?.email;
      const farmConfig = email ? localStorage.getItem('farm_' + email) : null;
      
      // Message de bienvenue (optionnel)
      const alert = await this.alertController.create({
        header: 'Bienvenue',
        message: `Bonjour ${firstName || ''} !`,
        buttons: ['OK']
      });
      await alert.present();
      
      // ============ REDIRECTION INTELLIGENTE ============
      if (farmConfig) {
        // 🔵 ANCIEN CLIENT : Ferme déjà configurée → Dashboard
        console.log('🏠 Ancien client - Redirection vers Dashboard');
        setTimeout(() => {
          this.router.navigate(['/dashboard']);
        }, 1500);
      } else {
        // 🟢 NOUVEAU CLIENT : Pas de ferme → Farm Setup
        console.log('🌱 Nouveau client - Redirection vers Farm Setup');
        setTimeout(() => {
          this.router.navigate(['/farm-setup']);
        }, 1500);
      }
      
      return true;
      
    } catch (error: any) {
      console.error('❌ Erreur Google:', error);
      console.error('Code:', error.code);
      console.error('Message:', error.message);
      
      let message = 'Impossible de se connecter avec Google.';
      
      if (error.code === 'auth/popup-closed-by-user') {
        message = 'Connexion annulée. Vous avez fermé la fenêtre.';
      } else if (error.code === 'auth/popup-blocked') {
        message = 'La fenêtre Google a été bloquée. Autorisez les popups.';
      }
      
      const alert = await this.alertController.create({
        header: 'Erreur',
        message: message,
        buttons: ['OK']
      });
      await alert.present();
      
      return false;
    }
  }

  // ============ MOT DE PASSE OUBLIÉ ============
  async sendPasswordResetEmail(email: string): Promise<boolean> {
    try {
      await this.afAuth.sendPasswordResetEmail(email);
      
      const alert = await this.alertController.create({
        header: 'Succès',
        message: 'Email envoyé! Vérifiez votre boîte de réception.',
        buttons: ['OK']
      });
      await alert.present();
      
      return true;
    } catch (error: any) {
      console.error('Erreur:', error);
      
      let message = 'Impossible d\'envoyer l\'email.';
      if (error.code === 'auth/user-not-found') {
        message = 'Aucun compte avec cet email.';
      }
      
      const alert = await this.alertController.create({
        header: 'Erreur',
        message: message,
        buttons: ['OK']
      });
      await alert.present();
      
      return false;
    }
  }

  // ============ INSCRIPTION (Email/Mot de passe) ============
  async register(userData: any): Promise<boolean> {
    console.log('📝 Inscription pour:', userData.email);
    
    try {
      const result = await this.afAuth.createUserWithEmailAndPassword(
        userData.email, 
        userData.password
      );
      
      console.log('✅ Compte créé:', result.user?.uid);
      
      await result.user?.updateProfile({
        displayName: userData.firstName + ' ' + userData.lastName
      });
      
      const newUser = {
        uid: result.user?.uid,
        firstName: userData.firstName,
        lastName: userData.lastName,
        email: userData.email,
        phone: userData.phone,
        registrationDate: new Date().toISOString(),
        farmConfigured: false
      };
      
      localStorage.setItem('user_' + userData.email, JSON.stringify(newUser));
      localStorage.setItem('current_user', JSON.stringify(newUser));
      localStorage.setItem('current_user_email', userData.email);
      
      console.log('🔄 Nouvel utilisateur → Farm Setup');
      
      setTimeout(() => {
        this.router.navigate(['/farm-setup']);
      }, 100);
      
      return true;
      
    } catch (error: any) {
      console.error('❌ Erreur:', error);
      
      let message = 'Impossible de créer le compte.';
      if (error.code === 'auth/email-already-in-use') {
        message = 'Cet email est déjà utilisé.';
      } else if (error.code === 'auth/weak-password') {
        message = 'Le mot de passe est trop faible (minimum 6 caractères).';
      }
      
      const alert = await this.alertController.create({
        header: 'Erreur',
        message: message,
        buttons: ['OK']
      });
      await alert.present();
      
      return false;
    }
  }

  // ============ CONNEXION (Email/Mot de passe) ============
  async login(email: string, password: string): Promise<boolean> {
    console.log('🔐 Connexion pour:', email);
    
    try {
      const result = await this.afAuth.signInWithEmailAndPassword(email, password);
      
      console.log('✅ Connexion réussie:', result.user?.uid);
      
      let user = {
        uid: result.user?.uid,
        email: result.user?.email,
        displayName: result.user?.displayName,
        farmConfigured: false
      };
      
      const localUserStr = localStorage.getItem('user_' + email);
      if (localUserStr) {
        user = { ...user, ...JSON.parse(localUserStr) };
      }
      
      localStorage.setItem('current_user', JSON.stringify(user));
      localStorage.setItem('current_user_email', email);
      
      // ============ VÉRIFICATION INTELLIGENTE ============
      const farmConfig = localStorage.getItem('farm_' + email);
      
      if (farmConfig) {
        console.log('🏠 Ancien client - Redirection vers Dashboard');
        setTimeout(() => {
          this.router.navigate(['/dashboard']);
        }, 100);
      } else {
        console.log('🌱 Nouveau client - Redirection vers Farm Setup');
        setTimeout(() => {
          this.router.navigate(['/farm-setup']);
        }, 100);
      }
      
      return true;
      
    } catch (error: any) {
      console.error('❌ Erreur:', error);
      
      let message = 'Email ou mot de passe incorrect.';
      if (error.code === 'auth/user-not-found') {
        message = 'Aucun compte avec cet email.';
      } else if (error.code === 'auth/wrong-password') {
        message = 'Mot de passe incorrect.';
      } else if (error.code === 'auth/too-many-requests') {
        message = 'Trop de tentatives. Réessayez plus tard.';
      }
      
      const alert = await this.alertController.create({
        header: 'Erreur',
        message: message,
        buttons: ['OK']
      });
      await alert.present();
      
      return false;
    }
  }

  // ============ DÉCONNEXION ============
  async logout(): Promise<void> {
    console.log('🚪 Déconnexion');
    await this.afAuth.signOut();
    localStorage.removeItem('current_user');
    localStorage.removeItem('current_user_email');
    this.router.navigate(['/login']);
  }

  // ============ VALIDATION EMAIL ============
  validateEmail(email: string): boolean {
    const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return re.test(email);
  }

  // ============ UTILITAIRES ============
  isAuthenticated(): boolean {
    return !!localStorage.getItem('current_user');
  }

  getCurrentUser(): any {
    const userStr = localStorage.getItem('current_user');
    return userStr ? JSON.parse(userStr) : null;
  }
}