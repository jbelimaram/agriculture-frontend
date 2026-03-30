import { Component, OnInit, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { TranslateModule } from '@ngx-translate/core';
import { RouterModule } from '@angular/router';
import { HttpClientModule } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { AuthStateService } from '../../services/auth-state.service';
import { TranslationService } from '../../services/translation.service';
import { TranslateService } from '@ngx-translate/core';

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
    RouterModule,
    HttpClientModule
  ]
})
export class AuthModalComponent implements OnInit, OnChanges {
  @Input() isOpen: boolean = false;
  @Input() initialTab: 'login' | 'register' = 'login';
  @Output() closeModal = new EventEmitter<void>();

  activeTab: 'login' | 'register' = 'login';
  loginForm: FormGroup;
  registerForm: FormGroup;
  showPassword = false;
  showConfirmPassword = false;
  isLoading = false;
  formError = '';
  captchaCode = '';
  private loginAttempts = 0;
  private readonly MAX_LOGIN_ATTEMPTS = 3;
  private serverCaptcha = '';
  currentLang: string = 'fr';
  passwordCriteria = {
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    special: false
  };
  private apiUrl = 'http://127.0.0.1:8000';

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService,
    private authState: AuthStateService,
    private alertController: AlertController,
    private translationService: TranslationService,
    private translate: TranslateService
  ) {
    console.log('🔧 AuthModalComponent constructor');
    this.loginForm = this.fb.group({
      email: ['', {
        validators: [Validators.required, Validators.email]
      }],
      password: ['', [Validators.required, Validators.minLength(6)]],
      captcha: ['', Validators.required]
    });

    this.registerForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
      lastName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
      email: ['', {
        validators: [Validators.required, Validators.email]
      }],
      phone: ['', [Validators.required, Validators.pattern('^[0-9]{8}$')]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
      terms: [false, [Validators.requiredTrue]]
    }, { validators: this.passwordMatchValidator });

    this.currentLang = this.translationService.getCurrentLang();
  }

  ngOnInit() {
    console.log('🔧 AuthModalComponent ngOnInit, isOpen:', this.isOpen);
    this.activeTab = this.initialTab;
    this.generateCaptcha();
    this.registerForm.get('password')?.valueChanges.subscribe(value => {
      this.checkPasswordCriteria(value || '');
    });
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['initialTab'] && !changes['initialTab'].firstChange) {
      this.activeTab = changes['initialTab'].currentValue;
      this.resetForms();
    }
    if (changes['isOpen'] && changes['isOpen'].currentValue === true) {
      this.resetForms();
    }
  }

  close() {
    this.isOpen = false;
    this.resetForms();
    this.closeModal.emit();
  }

  changeLanguage(lang: string): void {
    this.translationService.switchLanguage(lang);
    this.currentLang = lang;
  }

  resetForms() {
    this.loginForm.reset({ email: '', password: '', captcha: '' });
    this.registerForm.reset({
      firstName: '', lastName: '', email: '', phone: '', password: '', confirmPassword: '', terms: false
    });
    this.formError = '';
    this.isLoading = false;
    this.loginAttempts = 0;
    this.generateCaptcha();
  }

  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password')?.value;
    const confirmPassword = control.get('confirmPassword')?.value;
    if (password && confirmPassword && password !== confirmPassword) {
      return { passwordMismatch: true };
    }
    return null;
  }

  // Getters for login
  get emailInvalid(): boolean {
    const ctrl = this.loginForm.get('email');
    return !!(ctrl?.invalid && (ctrl?.dirty || ctrl?.touched));
  }
  get emailError(): string {
    const ctrl = this.loginForm.get('email');
    if (ctrl?.errors?.['required']) return this.translate.instant('LOGIN.ERRORS.EMAIL_REQUIRED');
    if (ctrl?.errors?.['email']) return this.translate.instant('LOGIN.ERRORS.EMAIL_INVALID');
    return '';
  }
  get passwordInvalid(): boolean {
    const ctrl = this.loginForm.get('password');
    return !!(ctrl?.invalid && (ctrl?.dirty || ctrl?.touched));
  }
  get passwordError(): string {
    const ctrl = this.loginForm.get('password');
    if (ctrl?.errors?.['required']) return this.translate.instant('LOGIN.ERRORS.PASSWORD_REQUIRED');
    if (ctrl?.errors?.['minlength']) return this.translate.instant('LOGIN.ERRORS.PASSWORD_MINLENGTH');
    return '';
  }
  get captchaInvalid(): boolean {
    const ctrl = this.loginForm.get('captcha');
    return !!(ctrl?.invalid && (ctrl?.dirty || ctrl?.touched));
  }
  get captchaError(): string {
    const ctrl = this.loginForm.get('captcha');
    if (ctrl?.errors?.['required']) return this.translate.instant('LOGIN.ERRORS.CAPTCHA_REQUIRED');
    return '';
  }

  // Getters for register
  get firstNameInvalid(): boolean {
    const ctrl = this.registerForm.get('firstName');
    return !!(ctrl?.invalid && (ctrl?.dirty || ctrl?.touched));
  }
  get firstNameError(): string {
    const ctrl = this.registerForm.get('firstName');
    if (ctrl?.errors?.['required']) return this.translate.instant('REGISTER.ERRORS.FIRST_NAME_REQUIRED');
    if (ctrl?.errors?.['minlength']) return this.translate.instant('REGISTER.ERRORS.FIRST_NAME_MINLENGTH');
    return '';
  }
  get lastNameInvalid(): boolean {
    const ctrl = this.registerForm.get('lastName');
    return !!(ctrl?.invalid && (ctrl?.dirty || ctrl?.touched));
  }
  get lastNameError(): string {
    const ctrl = this.registerForm.get('lastName');
    if (ctrl?.errors?.['required']) return this.translate.instant('REGISTER.ERRORS.LAST_NAME_REQUIRED');
    if (ctrl?.errors?.['minlength']) return this.translate.instant('REGISTER.ERRORS.LAST_NAME_MINLENGTH');
    return '';
  }
  get registerEmailInvalid(): boolean {
    const ctrl = this.registerForm.get('email');
    return !!(ctrl?.invalid && (ctrl?.dirty || ctrl?.touched));
  }
  get registerEmailError(): string {
    const ctrl = this.registerForm.get('email');
    if (ctrl?.errors?.['required']) return this.translate.instant('REGISTER.ERRORS.EMAIL_REQUIRED');
    if (ctrl?.errors?.['email']) return this.translate.instant('REGISTER.ERRORS.EMAIL_INVALID');
    return '';
  }
  get phoneInvalid(): boolean {
    const ctrl = this.registerForm.get('phone');
    return !!(ctrl?.invalid && (ctrl?.dirty || ctrl?.touched));
  }
  get phoneError(): string {
    const ctrl = this.registerForm.get('phone');
    if (ctrl?.errors?.['required']) return this.translate.instant('REGISTER.ERRORS.PHONE_REQUIRED');
    if (ctrl?.errors?.['pattern']) return this.translate.instant('REGISTER.ERRORS.PHONE_INVALID');
    return '';
  }
  get registerPasswordInvalid(): boolean {
    const ctrl = this.registerForm.get('password');
    return !!(ctrl?.invalid && (ctrl?.dirty || ctrl?.touched));
  }
  get registerPasswordError(): string {
    const ctrl = this.registerForm.get('password');
    if (ctrl?.errors?.['required']) return this.translate.instant('REGISTER.ERRORS.PASSWORD_REQUIRED');
    if (ctrl?.errors?.['minlength']) return this.translate.instant('REGISTER.ERRORS.PASSWORD_MINLENGTH');
    return '';
  }
  get confirmPasswordInvalid(): boolean {
    const ctrl = this.registerForm.get('confirmPassword');
    return !!(ctrl?.invalid && (ctrl?.dirty || ctrl?.touched));
  }
  get confirmPasswordError(): string {
    const ctrl = this.registerForm.get('confirmPassword');
    if (ctrl?.errors?.['required']) return this.translate.instant('REGISTER.ERRORS.CONFIRM_PASSWORD_REQUIRED');
    if (this.registerForm.errors?.['passwordMismatch']) {
      return this.translate.instant('REGISTER.ERRORS.PASSWORD_MISMATCH');
    }
    return '';
  }
  get termsInvalid(): boolean {
    const ctrl = this.registerForm.get('terms');
    return !!(ctrl?.invalid && (ctrl?.dirty || ctrl?.touched));
  }
  get termsError(): string {
    const ctrl = this.registerForm.get('terms');
    if (ctrl?.errors?.['required']) return this.translate.instant('REGISTER.ERRORS.TERMS_REQUIRED');
    return '';
  }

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

  togglePassword() { this.showPassword = !this.showPassword; }
  toggleConfirmPassword() { this.showConfirmPassword = !this.showConfirmPassword; }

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
    const pwd = this.registerForm.get('password')?.value || '';
    this.checkPasswordCriteria(pwd);
  }

  async onLoginSubmit() {
    if (this.loginAttempts >= this.MAX_LOGIN_ATTEMPTS) {
      this.formError = this.translate.instant('LOGIN.ERRORS.TOO_MANY_ATTEMPTS');
      return;
    }
    if (this.loginForm.invalid) {
      this.markFormGroupTouched(this.loginForm);
      return;
    }
    const { email, password, captcha } = this.loginForm.value;
    if (captcha.toUpperCase() !== this.serverCaptcha.toUpperCase()) {
      this.formError = this.translate.instant('LOGIN.ERRORS.CAPTCHA_INCORRECT');
      this.generateCaptcha();
      this.loginForm.patchValue({ captcha: '' });
      this.loginAttempts++;
      return;
    }
    
    this.isLoading = true;
    this.formError = '';
    
    try {
      const user = await this.authService.login(email, password);
      
      this.close();

      // Redirection selon le rôle
      if (user.role === 'admin') {
        await this.router.navigate(['/admin']);
      } else if (user.hasFarm) {
        await this.router.navigate(['/dashboard']);
      } else {
        await this.router.navigate(['/farm-setup']);
      }
    } catch (error: any) {
      console.error('Erreur login:', error);
      this.formError = error.error?.detail || this.translate.instant('LOGIN.ERRORS.INVALID_CREDENTIALS');
      this.generateCaptcha();
      this.loginForm.patchValue({ captcha: '' });
      this.loginAttempts++;
    } finally {
      this.isLoading = false;
    }
  }

  async onRegisterSubmit() {
    if (this.registerForm.invalid) {
      this.markFormGroupTouched(this.registerForm);
      return;
    }

    const email = this.registerForm.get('email')?.value;
    this.isLoading = true;
    this.formError = '';

    try {
      const formValues = this.registerForm.value;
      const registrationData = {
        firstName: formValues.firstName,
        lastName: formValues.lastName,
        email: formValues.email,
        phone: formValues.phone,
        password: formValues.password
      };
      sessionStorage.setItem('temp_registration', JSON.stringify(registrationData));
      console.log('✅ Données temporaires sauvegardées');

      this.close();
      await this.router.navigate(['/farm-setup']);

    } catch (error) {
      console.error('Erreur inattendue:', error);
      this.formError = this.translate.instant('REGISTER.ERRORS.GENERIC');
    } finally {
      this.isLoading = false;
    }
  }

  signInWithGoogle() {
    window.location.href = 'http://127.0.0.1:8000/login/google';
  }

  markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) this.markFormGroupTouched(control);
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