import { Component, OnInit, Input, Output, EventEmitter, OnChanges, SimpleChanges, HostListener } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';

// ============ IMPORTS ============
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { TranslateModule } from '@ngx-translate/core';
import { RouterModule } from '@angular/router';

import { AuthService } from '../../services/auth.service';
import { AuthStateService } from '../../services/auth-state.service';
import { TranslationService } from '../../services/translation.service';
import { TranslateService } from '@ngx-translate/core';

// ============ IMPORTS FIREBASE ============
import { AngularFireAuth } from '@angular/fire/compat/auth';

@Component({
  selector: 'app-auth-modal',
  templateUrl: './auth-modal.component.html',
  styleUrls: ['./auth-modal.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    IonicModule,
    TranslateModule,
    RouterModule
  ]
})
export class AuthModalComponent implements OnInit, OnChanges {
  @Input() isOpen: boolean = false;
  @Input() initialTab: 'login' | 'register' = 'login';
  @Output() closeModal = new EventEmitter<void>();

  // Onglet actif
  activeTab: 'login' | 'register' = 'login';

  // Formulaire de login
  loginForm: FormGroup;
  
  // Formulaire d'inscription
  registerForm: FormGroup;

  // États
  showPassword = false;
  showConfirmPassword = false;
  isLoading = false;
  formError = '';
  
  // CAPTCHA
  captchaCode = '';
  private loginAttempts = 0;
  private readonly MAX_LOGIN_ATTEMPTS = 3;
  private serverCaptcha = '';

  // Langue courante
  currentLang: string = 'fr';

  // Critères de mot de passe
  passwordCriteria = {
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false
  };

  // ============ AJOUT POUR LA SÉCURITÉ 5 : LOGOUT AUTOMATIQUE ============
  private inactivityTimer: any;
  private readonly INACTIVITY_TIME = 30 * 60 * 1000; // 30 minutes en millisecondes
  private isLoggedIn: boolean = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService,
    private authState: AuthStateService,
    private alertController: AlertController,
    private translationService: TranslationService,
    private translate: TranslateService,
    private afAuth: AngularFireAuth
  ) {
    // Initialisation du formulaire de login
    this.loginForm = this.fb.group({
      email: ['', {
        validators: [
          Validators.required, 
          Validators.email,
          this.validateEmailLocalPart.bind(this)
        ]
      }],
      password: ['', [Validators.required, Validators.minLength(6)]],
      captcha: ['', Validators.required],
      remember: [false]
    });

    // Initialisation du formulaire d'inscription AVEC VALIDATIONS AJOUTÉES
    this.registerForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
      lastName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
      email: ['', {
        validators: [
          Validators.required, 
          Validators.email,
          this.validateEmailLocalPart.bind(this)
        ]
      }],
      phone: ['', [Validators.required, Validators.pattern('^[0-9]{8}$')]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
      terms: [false, [Validators.requiredTrue]]
    }, { validators: this.passwordMatchValidator });

    this.currentLang = this.translationService.getCurrentLang();
  }

  ngOnInit() {
    console.log('📱 AuthModal initialisé avec tab:', this.initialTab);
    this.activeTab = this.initialTab;
    this.generateCaptcha();
    
    // Surveiller les changements de mot de passe pour les critères
    this.registerForm.get('password')?.valueChanges.subscribe(value => {
      this.checkPasswordCriteria(value || '');
    });

    // Initialiser le système de logout automatique
    this.initInactivityLogout();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['initialTab'] && !changes['initialTab'].firstChange) {
      console.log('📱 Changement d\'onglet vers:', changes['initialTab'].currentValue);
      this.activeTab = changes['initialTab'].currentValue;
      this.resetForms();
    }
    
    if (changes['isOpen'] && changes['isOpen'].currentValue === true) {
      console.log('📱 Modale ouverte avec onglet:', this.activeTab);
      this.resetForms();
    }
  }

  // ============ AJOUT POUR LA SÉCURITÉ 5 : SYSTÈME DE LOGOUT AUTOMATIQUE ============

  /**
   * Initialise le système de déconnexion automatique
   */
  private initInactivityLogout() {
    if (typeof window !== 'undefined') {
      // Détecter l'activité de l'utilisateur
      const events = ['mousemove', 'keypress', 'click', 'scroll', 'touchstart'];
      events.forEach(event => {
        window.addEventListener(event, () => this.resetInactivityTimer());
      });
    }
  }

  /**
   * Démarre le compteur d'inactivité
   */
  private startInactivityTimer() {
    this.clearInactivityTimer();
    if (this.isLoggedIn) {
      this.inactivityTimer = setTimeout(() => {
        this.logoutDueToInactivity();
      }, this.INACTIVITY_TIME);
    }
  }

  /**
   * Réinitialise le compteur d'inactivité
   */
  private resetInactivityTimer() {
    if (this.isLoggedIn) {
      this.clearInactivityTimer();
      this.inactivityTimer = setTimeout(() => {
        this.logoutDueToInactivity();
      }, this.INACTIVITY_TIME);
    }
  }

  /**
   * Nettoie le compteur d'inactivité
   */
  private clearInactivityTimer() {
    if (this.inactivityTimer) {
      clearTimeout(this.inactivityTimer);
    }
  }

  /**
   * Déconnexion due à l'inactivité
   */
  private async logoutDueToInactivity() {
    console.log('⏰ Déconnexion automatique pour inactivité');
    
    // Afficher une alerte
    const alert = await this.alertController.create({
      header: 'Déconnexion automatique',
      message: 'Vous avez été déconnecté pour inactivité (30 minutes sans activité).',
      buttons: ['OK']
    });
    await alert.present();

    // Déconnecter
    await this.authService.logout();
    this.isLoggedIn = false;
    this.router.navigate(['/login']);
  }

  /**
   * À appeler après une connexion réussie
   */
  private afterLoginSuccess() {
    this.isLoggedIn = true;
    this.startInactivityTimer();
  }

  // ============ VALIDATEUR PERSONNALISÉ POUR EMAIL ============
  /**
   * Valide que l'email a au moins 3 caractères avant le @
   */
  validateEmailLocalPart(control: AbstractControl): ValidationErrors | null {
    const email = control.value;
    
    if (!email) return null;
    
    // Séparer la partie locale (avant @)
    const localPart = email.split('@')[0];
    
    // Vérifier si la partie locale existe et a au moins 3 caractères
    if (!localPart || localPart.length < 3) {
      return { localPartTooShort: true };
    }
    
    return null;
  }

  // ============ GESTION DE LA MODALE ============
  close() {
    console.log('📱 Fermeture de la modale');
    this.isOpen = false;
    this.resetForms();
    this.closeModal.emit();
  }

  // ============ GESTION DE LA LANGUE ============
  changeLanguage(lang: string): void {
    this.translationService.switchLanguage(lang);
    this.currentLang = lang;
  }

  // ============ RÉINITIALISATION DES FORMULAIRES ============
  resetForms() {
    this.loginForm.reset({
      email: '',
      password: '',
      captcha: '',
      remember: false
    });
    
    this.registerForm.reset({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      terms: false
    });
    
    this.formError = '';
    this.isLoading = false;
    this.loginAttempts = 0;
    this.generateCaptcha();
  }

  // ============ VALIDATEUR MOT DE PASSE ============
  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password')?.value;
    const confirmPassword = control.get('confirmPassword')?.value;
    
    if (password && confirmPassword && password !== confirmPassword) {
      return { passwordMismatch: true };
    }
    return null;
  }

  // ============ GETTERS LOGIN ============
  get emailInvalid(): boolean {
    const control = this.loginForm.get('email');
    return !!(control?.invalid && (control?.dirty || control?.touched));
  }

  get emailError(): string {
    const control = this.loginForm.get('email');
    if (control?.errors?.['required']) {
      return this.translate.instant('LOGIN.ERRORS.EMAIL_REQUIRED');
    }
    if (control?.errors?.['email']) {
      return this.translate.instant('LOGIN.ERRORS.EMAIL_INVALID');
    }
    return '';
  }

  get localPartError(): boolean {
    return !!this.loginForm?.get('email')?.errors?.['localPartTooShort'] || 
           !!this.registerForm?.get('email')?.errors?.['localPartTooShort'];
  }

  get localPartErrorMessage(): string {
    return 'La partie avant @ doit contenir au moins 3 caractères';
  }

  get passwordInvalid(): boolean {
    const control = this.loginForm.get('password');
    return !!(control?.invalid && (control?.dirty || control?.touched));
  }

  get passwordError(): string {
    const control = this.loginForm.get('password');
    if (control?.errors?.['required']) {
      return this.translate.instant('LOGIN.ERRORS.PASSWORD_REQUIRED');
    }
    if (control?.errors?.['minlength']) {
      return this.translate.instant('LOGIN.ERRORS.PASSWORD_MINLENGTH');
    }
    return '';
  }

  get captchaInvalid(): boolean {
    const control = this.loginForm.get('captcha');
    return !!(control?.invalid && (control?.dirty || control?.touched));
  }

  get captchaError(): string {
    const control = this.loginForm.get('captcha');
    if (control?.errors?.['required']) {
      return this.translate.instant('LOGIN.ERRORS.CAPTCHA_REQUIRED');
    }
    return '';
  }

  // ============ GETTERS REGISTER AVEC NOUVELLES VALIDATIONS ============
  get firstNameInvalid(): boolean {
    const control = this.registerForm.get('firstName');
    return !!(control?.invalid && (control?.dirty || control?.touched));
  }

  get firstNameError(): string {
    const control = this.registerForm.get('firstName');
    if (control?.errors?.['required']) return 'Prénom requis';
    if (control?.errors?.['minlength']) return 'Prénom trop court (minimum 3 caractères)';
    if (control?.errors?.['maxlength']) return 'Prénom trop long (maximum 50 caractères)';
    return '';
  }

  get lastNameInvalid(): boolean {
    const control = this.registerForm.get('lastName');
    return !!(control?.invalid && (control?.dirty || control?.touched));
  }

  get lastNameError(): string {
    const control = this.registerForm.get('lastName');
    if (control?.errors?.['required']) return 'Nom requis';
    if (control?.errors?.['minlength']) return 'Nom trop court (minimum 3 caractères)';
    if (control?.errors?.['maxlength']) return 'Nom trop long (maximum 50 caractères)';
    return '';
  }

  get registerEmailInvalid(): boolean {
    const control = this.registerForm.get('email');
    return !!(control?.invalid && (control?.dirty || control?.touched));
  }

  get registerEmailError(): string {
    const control = this.registerForm.get('email');
    if (control?.errors?.['required']) return this.translate.instant('REGISTER.ERRORS.EMAIL_REQUIRED');
    if (control?.errors?.['email']) return this.translate.instant('REGISTER.ERRORS.EMAIL_INVALID');
    return '';
  }

  get phoneInvalid(): boolean {
    const control = this.registerForm.get('phone');
    return !!(control?.invalid && (control?.dirty || control?.touched));
  }

  get phoneError(): string {
    const control = this.registerForm.get('phone');
    if (control?.errors?.['required']) return 'Téléphone requis';
    if (control?.errors?.['pattern']) return 'Le numéro doit contenir exactement 8 chiffres';
    return '';
  }

  get registerPasswordInvalid(): boolean {
    const control = this.registerForm.get('password');
    return !!(control?.invalid && (control?.dirty || control?.touched));
  }

  get registerPasswordError(): string {
    const control = this.registerForm.get('password');
    if (control?.errors?.['required']) return this.translate.instant('REGISTER.ERRORS.PASSWORD_REQUIRED');
    if (control?.errors?.['minlength']) return this.translate.instant('REGISTER.ERRORS.PASSWORD_MINLENGTH');
    return '';
  }

  get confirmPasswordInvalid(): boolean {
    const control = this.registerForm.get('confirmPassword');
    return !!(control?.invalid && (control?.dirty || control?.touched));
  }

  get confirmPasswordError(): string {
    const control = this.registerForm.get('confirmPassword');
    if (control?.errors?.['required']) return this.translate.instant('REGISTER.ERRORS.CONFIRM_PASSWORD_REQUIRED');
    if (this.registerForm.errors?.['passwordMismatch']) {
      return this.translate.instant('REGISTER.ERRORS.PASSWORD_MISMATCH');
    }
    return '';
  }

  get termsInvalid(): boolean {
    const control = this.registerForm.get('terms');
    return !!(control?.invalid && (control?.dirty || control?.touched));
  }

  get termsError(): string {
    const control = this.registerForm.get('terms');
    if (control?.errors?.['required']) return this.translate.instant('REGISTER.ERRORS.TERMS_REQUIRED');
    return '';
  }

  // ============ CAPTCHA ============
  generateCaptcha() {
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let captcha = '';
    for (let i = 0; i < 5; i++) {
      captcha += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    this.captchaCode = captcha;
    this.serverCaptcha = captcha;
  }

  refreshCaptcha() {
    this.generateCaptcha();
    this.loginForm.patchValue({ captcha: '' });
  }

  // ============ MOT DE PASSE ============
  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  checkPasswordCriteria(password: string): void {
    this.passwordCriteria = {
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      special: /[^A-Za-z0-9]/.test(password)
    };
  }

  onPasswordChange(): void {
    const password = this.registerForm.get('password')?.value || '';
    this.checkPasswordCriteria(password);
  }

  // ============ CONNEXION ============
  async onLoginSubmit() {
    console.log('🔐 SUBMIT LOGIN DANS MODALE');
    
    if (this.loginAttempts >= this.MAX_LOGIN_ATTEMPTS) {
      this.formError = this.translate.instant('LOGIN.ERRORS.TOO_MANY_ATTEMPTS');
      return;
    }

    if (this.loginForm.invalid) {
      this.markFormGroupTouched(this.loginForm);
      return;
    }

    const { email, password, captcha, remember } = this.loginForm.value;
    
    const userCaptcha = captcha.toUpperCase();
    const serverCaptcha = this.serverCaptcha.toUpperCase();
    
    if (userCaptcha !== serverCaptcha) {
      this.formError = this.translate.instant('LOGIN.ERRORS.CAPTCHA_INCORRECT');
      this.generateCaptcha();
      this.loginForm.patchValue({ captcha: '' });
      this.loginAttempts++;
      return;
    }

    if (!this.authService.validateEmail(email)) {
      this.formError = this.translate.instant('LOGIN.ERRORS.EMAIL_INVALID');
      return;
    }

    this.isLoading = true;
    this.formError = '';

    try {
      console.log('🔄 Connexion en cours...');
      const success = await this.authService.login(email, password);
      
      if (success) {
        console.log('✅ Connexion réussie, fermeture de la modale');
        
        // Activer le logout automatique
        this.afterLoginSuccess();
        
        this.close();
        this.router.navigate(['/dashboard']);
      } else {
        this.formError = this.translate.instant('LOGIN.ERRORS.INVALID_CREDENTIALS');
        this.generateCaptcha();
        this.loginForm.patchValue({ captcha: '' });
        this.loginAttempts++;
        this.isLoading = false;
      }
      
    } catch (error) {
      console.error('Erreur:', error);
      this.formError = this.translate.instant('LOGIN.ERRORS.CONNECTION_ERROR');
      this.isLoading = false;
    }
  }

  // ============ INSCRIPTION ============
  async onRegisterSubmit() {
    console.log('📝 SUBMIT REGISTER DANS MODALE');
    
    if (this.registerForm.invalid) {
      this.markFormGroupTouched(this.registerForm);
      return;
    }

    this.isLoading = true;
    this.formError = '';

    try {
      const formValues = this.registerForm.value;
      
      console.log('🔥 Création du compte Firebase pour:', formValues.email);
      
      const result = await this.afAuth.createUserWithEmailAndPassword(
        formValues.email,
        formValues.password
      );
      
      console.log('✅ Compte Firebase créé avec succès!');

      if (result.user) {
        await result.user.updateProfile({
          displayName: formValues.firstName + ' ' + formValues.lastName
        });
        console.log('✅ Profil mis à jour avec le nom');

        const newUser = {
          uid: result.user?.uid,
          firstName: formValues.firstName,
          lastName: formValues.lastName,
          email: formValues.email,
          phone: formValues.phone,
          registrationDate: new Date().toISOString(),
          farmConfigured: false
        };
        
        localStorage.setItem('user_' + formValues.email, JSON.stringify(newUser));
        localStorage.setItem('current_user', JSON.stringify(newUser));
        localStorage.setItem('current_user_email', formValues.email);
        
        this.authState.register(newUser);
        
        console.log('✅ Inscription réussie, fermeture de la modale');
        
        // Activer le logout automatique
        this.afterLoginSuccess();
        
        this.close();
        
        setTimeout(() => {
          this.router.navigate(['/farm-setup']);
        }, 100);
      }

    } catch (error: any) {
      console.error('❌ Erreur inscription:', error);
      
      let message = 'Erreur lors de l\'inscription.';
      if (error.code === 'auth/email-already-in-use') {
        message = 'Cet email est déjà utilisé.';
      } else if (error.code === 'auth/weak-password') {
        message = 'Le mot de passe est trop faible.';
      } else if (error.code === 'auth/invalid-email') {
        message = 'Email invalide.';
      }

      const alert = await this.alertController.create({
        header: 'Erreur',
        message: message,
        buttons: ['OK']
      });
      await alert.present();

    } finally {
      this.isLoading = false;
    }
  }

  // ============ CONNEXION GOOGLE ============
  async signInWithGoogle() {
    console.log('🔐 Connexion Google');
    
    if (this.isLoading) return;
    
    this.isLoading = true;
    
    try {
      const success = await this.authService.signInWithGoogle();
      if (success) {
        console.log('✅ Connexion Google réussie, fermeture de la modale');
        
        // Activer le logout automatique
        this.afterLoginSuccess();
        
        this.close();
        this.router.navigate(['/dashboard']);
      } else {
        this.isLoading = false;
      }
    } catch (error) {
      console.error('Erreur Google:', error);
      this.isLoading = false;
    }
  }

  // ============ MOT DE PASSE OUBLIÉ ============
  async openResetModal() {
    const alert = await this.alertController.create({
      header: this.translate.instant('LOGIN.RESET_TITLE'),
      inputs: [
        {
          name: 'email',
          type: 'email',
          placeholder: this.translate.instant('LOGIN.EMAIL_PLACEHOLDER')
        }
      ],
      buttons: [
        {
          text: this.translate.instant('LOGIN.CANCEL'),
          role: 'cancel'
        },
        {
          text: this.translate.instant('LOGIN.SEND_LINK'),
          handler: async (data) => {
            if (data.email) {
              const result = await this.authService.sendPasswordResetEmail(data.email);
              if (result) {
                const successAlert = await this.alertController.create({
                  header: 'Succès',
                  message: this.translate.instant('LOGIN.RESET_SUCCESS', { email: data.email }),
                  buttons: ['OK']
                });
                await successAlert.present();
              }
            }
          }
        }
      ]
    });
    await alert.present();
  }

  // ============ UTILITAIRES ============
  markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  handleImageError(event: any) {
    const img = event.target as HTMLImageElement;
    img.src = 'assets/photos/logo-default.png';
  }

  openTerms(event: Event): void {
    event.preventDefault();
    this.showTermsModal();
  }

  openPrivacy(event: Event): void {
    event.preventDefault();
    this.showPrivacyModal();
  }

  private async showTermsModal(): Promise<void> {
    const alert = await this.alertController.create({
      header: this.translate.instant('REGISTER.TERMS_TITLE'),
      message: this.translate.instant('REGISTER.TERMS_CONTENT'),
      buttons: [this.translate.instant('COMMON.CLOSE')]
    });
    await alert.present();
  }

  private async showPrivacyModal(): Promise<void> {
    const alert = await this.alertController.create({
      header: this.translate.instant('REGISTER.PRIVACY_TITLE'),
      message: this.translate.instant('REGISTER.PRIVACY_CONTENT'),
      buttons: [this.translate.instant('COMMON.CLOSE')]
    });
    await alert.present();
  }
}