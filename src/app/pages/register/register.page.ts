import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router } from '@angular/router';
import { AlertController, LoadingController } from '@ionic/angular';
import { AuthService } from '../../services/auth.service';
import { TranslationService } from '../../services/translation.service';
import { TranslateService } from '@ngx-translate/core';

// ============ IMPORTS FIREBASE ============
import { AngularFireAuth } from '@angular/fire/compat/auth';

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  standalone: false
})
export class RegisterPage implements OnInit {
  registerForm: FormGroup;
  
  showPassword = false;
  showConfirmPassword = false;
  isLoading = false;
  
  // Langue courante
  currentLang: string = 'fr';
  
  passwordCriteria = {
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false
  };

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService,
    private alertController: AlertController,
    private loadingController: LoadingController,
    private translationService: TranslationService,
    private translate: TranslateService,
    // ============ AJOUT FIREBASE ============
    private afAuth: AngularFireAuth
  ) {
    this.registerForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(6)]], // Changé à 6 pour Firebase
      confirmPassword: ['', [Validators.required]],
      terms: [false, [Validators.requiredTrue]]
    }, { validators: this.passwordMatchValidator });
    
    this.currentLang = this.translationService.getCurrentLang();
  }

  ngOnInit() {
    this.registerForm.get('password')?.valueChanges.subscribe(value => {
      this.checkPasswordCriteria(value || '');
    });
  }

  // ============ GESTION DE LA LANGUE ============
  changeLanguage(lang: string): void {
    this.translationService.switchLanguage(lang);
    this.currentLang = lang;
  }

  getCurrentLang(): string {
    return this.currentLang;
  }

  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password')?.value;
    const confirmPassword = control.get('confirmPassword')?.value;
    
    if (password && confirmPassword && password !== confirmPassword) {
      return { passwordMismatch: true };
    }
    return null;
  }

  get firstNameInvalid(): boolean {
    const control = this.registerForm.get('firstName');
    return !!(control?.invalid && (control?.dirty || control?.touched));
  }

  get firstNameError(): string {
    const control = this.registerForm.get('firstName');
    if (control?.errors?.['required']) return this.translate.instant('REGISTER.ERRORS.FIRST_NAME_REQUIRED');
    if (control?.errors?.['minlength']) return this.translate.instant('REGISTER.ERRORS.FIRST_NAME_MINLENGTH');
    return '';
  }

  get lastNameInvalid(): boolean {
    const control = this.registerForm.get('lastName');
    return !!(control?.invalid && (control?.dirty || control?.touched));
  }

  get lastNameError(): string {
    const control = this.registerForm.get('lastName');
    if (control?.errors?.['required']) return this.translate.instant('REGISTER.ERRORS.LAST_NAME_REQUIRED');
    if (control?.errors?.['minlength']) return this.translate.instant('REGISTER.ERRORS.LAST_NAME_MINLENGTH');
    return '';
  }

  get emailInvalid(): boolean {
    const control = this.registerForm.get('email');
    return !!(control?.invalid && (control?.dirty || control?.touched));
  }

  get emailError(): string {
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
    if (control?.errors?.['required']) return this.translate.instant('REGISTER.ERRORS.PHONE_REQUIRED');
    return '';
  }

  get passwordInvalid(): boolean {
    const control = this.registerForm.get('password');
    return !!(control?.invalid && (control?.dirty || control?.touched));
  }

  get passwordError(): string {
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

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword(): void {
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

  // ============ INSCRIPTION AVEC FIREBASE (SANS NOTIFICATION) ============
  async onSubmit(): Promise<void> {
    console.log('📝 DÉBUT INSCRIPTION');
    
    if (this.registerForm.invalid) {
      console.log('❌ Formulaire invalide');
      this.markFormGroupTouched(this.registerForm);
      return;
    }

    const formValues = this.registerForm.value;
    
    this.isLoading = true;

    try {
      // ============ 1. CRÉATION DU COMPTE FIREBASE ============
      console.log('🔥 Création du compte Firebase pour:', formValues.email);
      
      const result = await this.afAuth.createUserWithEmailAndPassword(
        formValues.email,
        formValues.password
      );
      
      console.log('✅ Compte Firebase créé avec succès!');
      console.log('✅ UID:', result.user?.uid);
      console.log('✅ Email:', result.user?.email);

      // ============ 2. AJOUT DU NOM ============
      if (result.user) {
        await result.user.updateProfile({
          displayName: formValues.firstName + ' ' + formValues.lastName
        });
        console.log('✅ Profil mis à jour avec le nom');
      }

      // ============ 3. SAUVEGARDE LOCALE ============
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
      
      console.log('✅ Données sauvegardées dans localStorage');

      // ============ 4. REDIRECTION DIRECTE (SANS NOTIFICATION) ============
      console.log('🔄 Redirection vers farm-setup');
      
      // Redirection immédiate sans toast
      this.router.navigate(['/farm-setup']);

    } catch (error: any) {
      console.error('❌ ERREUR Firebase:', error);
      console.error('❌ Code:', error.code);
      console.error('❌ Message:', error.message);

      // ============ 5. GESTION DES ERREURS ============
      let message = 'Erreur lors de l\'inscription.';
      
      if (error.code === 'auth/email-already-in-use') {
        message = '❌ Cet email est déjà utilisé. Veuillez en choisir un autre.';
      } else if (error.code === 'auth/weak-password') {
        message = '❌ Mot de passe trop faible. Minimum 6 caractères.';
      } else if (error.code === 'auth/invalid-email') {
        message = '❌ Email invalide.';
      } else if (error.code === 'auth/network-request-failed') {
        message = '❌ Problème de connexion internet.';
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

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  private async showAlert(header: string, message: string): Promise<void> {
    const alert = await this.alertController.create({
      header,
      message,
      buttons: [this.translate.instant('COMMON.OK')]
    });
    await alert.present();
  }

  handleImageError(event: any): void {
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