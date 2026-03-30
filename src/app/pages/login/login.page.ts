import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { TranslationService } from '../../services/translation.service';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: false
})
export class LoginPage implements OnInit {
  loginForm: FormGroup;
  
  showPassword = false;
  captchaCode = '';
  
  isLoading = false;
  formError = '';
  
  private loginAttempts = 0;
  private readonly MAX_LOGIN_ATTEMPTS = 3;
  private serverCaptcha = '';
  
  currentLang: string = 'fr';

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService,
    private translationService: TranslationService,
    private translate: TranslateService
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      captcha: ['', Validators.required]
    });
    
    this.currentLang = this.translationService.getCurrentLang();
  }

  ngOnInit() {
    this.generateCaptcha();
    this.isLoading = false;
  }

  ionViewWillEnter() {
    this.isLoading = false;
    this.formError = '';
    this.generateCaptcha();
  }

  // ============ GESTION DE LA LANGUE ============
  changeLanguage(lang: string): void {
    this.translationService.switchLanguage(lang);
    this.currentLang = lang;
  }

  getCurrentLang(): string {
    return this.currentLang;
  }

  // ============ GETTERS ============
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

  // ============ CONNEXION ============
  async onSubmit() {
    console.log('🔐 SUBMIT LOGIN');
    
    if (this.loginAttempts >= this.MAX_LOGIN_ATTEMPTS) {
      this.formError = this.translate.instant('LOGIN.ERRORS.TOO_MANY_ATTEMPTS');
      return;
    }

    if (this.loginForm.invalid) {
      this.markFormGroupTouched(this.loginForm);
      return;
    }

    const { email, password, captcha } = this.loginForm.value;
    
    const userCaptcha = captcha.toUpperCase();
    const serverCaptcha = this.serverCaptcha.toUpperCase();
    
    if (userCaptcha !== serverCaptcha) {
      this.formError = this.translate.instant('LOGIN.ERRORS.CAPTCHA_INCORRECT');
      this.generateCaptcha();
      this.loginForm.patchValue({ captcha: '' });
      this.loginAttempts++;
      return;
    }

    this.isLoading = true;
    this.formError = '';

    try {
      console.log('🔄 Connexion en cours...');
      const user = await this.authService.login(email, password);
      
      console.log('✅ Connexion réussie:', user);

      // Réinitialiser le formulaire après connexion réussie
      this.resetForm();

      // Redirection selon le rôle
      if (user.role === 'admin') {
        await this.router.navigate(['/admin']);
      } else if (user.hasFarm) {
        await this.router.navigate(['/dashboard']);
      } else {
        await this.router.navigate(['/farm-setup']);
      }
    } catch (error: any) {
      console.error('Erreur:', error);
      this.formError = error.error?.detail || this.translate.instant('LOGIN.ERRORS.CONNECTION_ERROR');
      this.isLoading = false;
    }
  }

  // ============ RÉINITIALISATION DU FORMULAIRE ============
  private resetForm() {
    // Réinitialiser les valeurs du formulaire
    this.loginForm.reset({
      email: '',
      password: '',
      captcha: ''
    });
    
    // Marquer tous les champs comme non touchés
    Object.keys(this.loginForm.controls).forEach(key => {
      this.loginForm.get(key)?.markAsUntouched();
      this.loginForm.get(key)?.markAsPristine();
    });
    
    // Réinitialiser l'état du formulaire
    this.loginForm.markAsUntouched();
    this.loginForm.markAsPristine();
    
    // Générer un nouveau captcha
    this.generateCaptcha();
    
    // Réinitialiser le compteur de tentatives
    this.loginAttempts = 0;
    
    // Effacer les messages d'erreur
    this.formError = '';
  }

  // ============ CONNEXION GOOGLE ============
  signInWithGoogle() {
    window.location.href = 'http://127.0.0.1:8000/login/google';
  }

  // ============ NAVIGATION VERS INSCRIPTION ============
  goToRegister() {
    console.log('📝 Navigation vers register');
    this.router.navigate(['/register']);
  }

  // ============ UTILITAIRES ============
  togglePassword() {
    this.showPassword = !this.showPassword;
  }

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
}