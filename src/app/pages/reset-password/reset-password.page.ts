import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastController, LoadingController } from '@ionic/angular';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.page.html',
  styleUrls: ['./reset-password.page.scss'],
  standalone: false  // Pas de standalone: true (ou false)
  // Pas de standalone: true (ou false)
})
export class ResetPasswordPage implements OnInit {
  resetForm: FormGroup;
  token: string = '';
  tokenValid: boolean = true;
  isLoading = false;
  showPassword = false;
  showConfirmPassword = false;

  private apiUrl = 'http://127.0.0.1:8000';

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private toastController: ToastController,
    private loadingController: LoadingController,
    private translate: TranslateService
  ) {
    this.resetForm = this.fb.group({
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });
  }

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      this.token = params['token'];
      if (!this.token) {
        this.tokenValid = false;
      }
    });
  }

  passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('newPassword')?.value;
    const confirm = control.get('confirmPassword')?.value;
    if (password && confirm && password !== confirm) {
      return { passwordMismatch: true };
    }
    return null;
  }

  get newPassword() { return this.resetForm.get('newPassword')!; }
  get confirmPassword() { return this.resetForm.get('confirmPassword')!; }

  togglePassword() { this.showPassword = !this.showPassword; }
  toggleConfirmPassword() { this.showConfirmPassword = !this.showConfirmPassword; }

  async onSubmit() {
    if (this.resetForm.invalid) return;

    this.isLoading = true;
    const loading = await this.loadingController.create({
      message: this.translate.instant('RESET_PASSWORD.UPDATING')
    });
    await loading.present();

    try {
      await firstValueFrom(
        this.http.post(`${this.apiUrl}/reset-password/confirm`, {
          token: this.token,
          new_password: this.newPassword.value
        })
      );

      await loading.dismiss();
      const toast = await this.toastController.create({
        message: this.translate.instant('RESET_PASSWORD.SUCCESS'),
        duration: 3000,
        color: 'success',
        position: 'top'
      });
      await toast.present();
      this.router.navigate(['/accueil']);

    } catch (error: any) {
      console.error('Erreur reset:', error);
      await loading.dismiss();
      const message = error.error?.detail || this.translate.instant('RESET_PASSWORD.ERROR');
      const toast = await this.toastController.create({
        message,
        duration: 3000,
        color: 'danger',
        position: 'top'
      });
      await toast.present();

      if (error.status === 400) {
        this.tokenValid = false;
      }
    } finally {
      this.isLoading = false;
    }
  }
}