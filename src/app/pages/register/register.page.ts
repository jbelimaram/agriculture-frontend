import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors, AsyncValidatorFn } from '@angular/forms';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';
import { AuthService } from '../../services/auth.service';
import { TranslationService } from '../../services/translation.service';
import { TranslateService } from '@ngx-translate/core';
import { Observable, of } from 'rxjs';
import { map, catchError, debounceTime, switchMap, first } from 'rxjs/operators';
import { firstValueFrom } from 'rxjs';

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
    private translationService: TranslationService,
    private translate: TranslateService
  ) {
    this.registerForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', {
        validators: [Validators.required, Validators.email],
        asyncValidators: [this.emailAvailabilityValidator()],
        updateOn: 'blur'
      }],
      phone: ['', [Validators.required, Validators.pattern('^[0-9]{8}$')]],
      password: ['', [Validators.required, Validators.minLength(6)]],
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

  // ✅ AJOUT : Réinitialiser le formulaire quand on revient sur la page
  ionViewWillEnter() {
    this.resetForm();
  }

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

  emailAvailabilityValidator(): AsyncValidatorFn {
    return (control: AbstractControl): Observable<ValidationErrors | null> => {
      if (!control.value || control.errors) {
        return of(null);
      }
      
      // Ajouter un indicateur de vérification en cours
      control.setErrors({ checking: true });
      
      return control.valueChanges.pipe(
        debounceTime(500),
        switchMap(email => 
          this.authService.checkEmail(email).pipe(
            map(response => {
              if (!response.available) {
                return { emailTaken: true };
              }
              return null;
            }),
            catchError(() => of(null))
          )
        ),
        first()
      );
    };
  }

  // Getters...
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
    if (control?.errors?.['emailTaken']) return this.translate.instant('REGISTER.ERRORS.EMAIL_ALREADY_USED');
    if (control?.errors?.['checking']) return this.translate.instant('REGISTER.ERRORS.CHECKING_EMAIL');
    return '';
  }

  get phoneInvalid(): boolean {
    const control = this.registerForm.get('phone');
    return !!(control?.invalid && (control?.dirty || control?.touched));
  }

  get phoneError(): string {
    const control = this.registerForm.get('phone');
    if (control?.errors?.['required']) return this.translate.instant('REGISTER.ERRORS.PHONE_REQUIRED');
    if (control?.errors?.['pattern']) return this.translate.instant('REGISTER.ERRORS.PHONE_INVALID');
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

  async onSubmit(): Promise<void> {
    console.log('📝 Vérification email avant inscription');

    if (this.registerForm.invalid) {
      console.log('❌ Formulaire invalide');
      this.markFormGroupTouched(this.registerForm);
      return;
    }

    const formValues = this.registerForm.value;
    this.isLoading = true;

    try {
      // Vérification de l'email
      const emailCheck = await firstValueFrom(this.authService.checkEmail(formValues.email));
      
      // Cas 1: Réponse undefined
      if (emailCheck === undefined || emailCheck === null) {
        console.error('❌ Réponse de vérification email invalide (undefined)');
        await this.showAlert(
          this.translate.instant('COMMON.ERROR'),
          this.translate.instant('REGISTER.ERRORS.SERVER_ERROR')
        );
        this.isLoading = false;
        return;
      }
      
      // Cas 2: Email déjà utilisé
      if (!emailCheck.available) {
        await this.showAlert(
          this.translate.instant('REGISTER.ERRORS.EMAIL_ALREADY_USED'),
          this.translate.instant('REGISTER.ERRORS.EMAIL_ALREADY_USED_DESC')
        );
        this.isLoading = false;
        return;
      }

      // Cas 3: Email disponible - on continue
      const registrationData = {
        firstName: formValues.firstName,
        lastName: formValues.lastName,
        email: formValues.email,
        phone: formValues.phone,
        password: formValues.password
      };

      sessionStorage.setItem('temp_registration', JSON.stringify(registrationData));
      sessionStorage.setItem('registration_email', registrationData.email);

      // ✅ AJOUT : Réinitialiser le formulaire APRÈS sauvegarde réussie
      this.resetForm();

      console.log('✅ Données temporaires sauvegardées, redirection vers farm-setup');
      this.router.navigate(['/farm-setup']);
      
    } catch (error) {
      console.error('❌ Erreur lors de la vérification:', error);
      
      let errorMessage = this.translate.instant('REGISTER.ERRORS.GENERIC');
      if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      await this.showAlert(
        this.translate.instant('COMMON.ERROR'),
        errorMessage
      );
    } finally {
      this.isLoading = false;
    }
  }

  // ============ RÉINITIALISATION DU FORMULAIRE ============
  private resetForm(): void {
    // Réinitialiser les valeurs du formulaire
    this.registerForm.reset({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      terms: false
    });
    
    // Marquer tous les champs comme non touchés
    Object.keys(this.registerForm.controls).forEach(key => {
      this.registerForm.get(key)?.markAsUntouched();
      this.registerForm.get(key)?.markAsPristine();
    });
    
    // Réinitialiser l'état du formulaire
    this.registerForm.markAsUntouched();
    this.registerForm.markAsPristine();
    
    // Réinitialiser les critères de mot de passe
    this.passwordCriteria = {
      length: false,
      uppercase: false,
      lowercase: false,
      number: false,
      special: false
    };
    
    // Réinitialiser les états d'affichage
    this.showPassword = false;
    this.showConfirmPassword = false;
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