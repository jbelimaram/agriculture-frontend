import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';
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
  resetForm: FormGroup;
  
  showPassword = false;
  captchaCode = '';
  showResetModal = false;
  isResetting = false;
  resetSuccess = false;
  successMessage = '';
  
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
    private alertController: AlertController,
    private translationService: TranslationService,
    private translate: TranslateService
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      captcha: ['', Validators.required],
      remember: [false]
    });
    
    this.resetForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });
    
    this.currentLang = this.translationService.getCurrentLang();
  }

  ngOnInit() {
    this.generateCaptcha();
    this.isLoading = false;
    console.log('🔄 État initial: isLoading =', this.isLoading);
  }

  ionViewWillEnter() {
    this.isLoading = false;
    this.formError = '';
    this.generateCaptcha();
    console.log('🔄 Page active: isLoading réinitialisé à', this.isLoading);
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

  getEmailError(): string {
    const control = this.resetForm.get('email');
    if (!control?.value?.trim()) {
      return this.translate.instant('LOGIN.ERRORS.EMAIL_REQUIRED');
    }
    if (control.errors?.['email']) {
      return this.translate.instant('LOGIN.ERRORS.EMAIL_INVALID');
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
      
      if (!success) {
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

  // ============ CONNEXION GOOGLE ============
  async signInWithGoogle() {
    console.log('🔐 Connexion Google button clicked');
    
    if (this.isLoading) return;
    
    this.isLoading = true;
    
    try {
      const success = await this.authService.signInWithGoogle();
      if (!success) {
        this.isLoading = false;
      }
    } catch (error) {
      console.error('Erreur Google:', error);
      this.isLoading = false;
    }
  }

  // ============ NAVIGATION VERS INSCRIPTION ============
  goToRegister() {
    console.log('📝 Navigation vers register');
    this.router.navigate(['/register']);
  }

  // ============ RÉINITIALISATION ============
  openResetModal(event: Event) {
    event.preventDefault();
    this.showResetModal = true;
    this.resetForm.reset();
    this.resetSuccess = false;
    this.successMessage = '';
  }

  closeResetModal() {
    this.showResetModal = false;
    this.resetForm.reset();
    this.resetSuccess = false;
    this.isResetting = false;
  }

  async onResetSubmit() {
    if (this.resetForm.invalid) {
      this.markFormGroupTouched(this.resetForm);
      return;
    }

    const email = this.resetForm.get('email')?.value || '';

    if (!this.authService.validateEmail(email)) {
      const alert = await this.alertController.create({
        header: this.translate.instant('COMMON.ERROR'),
        message: this.translate.instant('LOGIN.ERRORS.EMAIL_INVALID'),
        buttons: [this.translate.instant('COMMON.OK')]
      });
      await alert.present();
      return;
    }

    this.isResetting = true;
    
    const result = await this.authService.sendPasswordResetEmail(email);
    
    if (result) {
      this.resetSuccess = true;
      this.successMessage = this.translate.instant('LOGIN.RESET_SUCCESS', { email: email });
      
      setTimeout(() => {
        if (this.showResetModal) {
          this.closeResetModal();
        }
      }, 3000);
    } else {
      this.isResetting = false;
    }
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