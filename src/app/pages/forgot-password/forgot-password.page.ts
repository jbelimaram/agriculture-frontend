import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ToastController } from '@ionic/angular';
import { TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.page.html',
  styleUrls: ['./forgot-password.page.scss'],
  standalone: false
})
export class ForgotPasswordPage {
  emailForm: FormGroup;
  isLoading = false;
  submitted = false;

  private apiUrl = 'http://127.0.0.1:8000';

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private toastController: ToastController,
    private translate: TranslateService
  ) {
    this.emailForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });
  }

  async onSubmit() {
    if (this.emailForm.invalid) {
      this.markFormGroupTouched(this.emailForm);
      return;
    }

    this.isLoading = true;
    try {
      // Appel au endpoint correct : /reset-password
      await firstValueFrom(
        this.http.post(`${this.apiUrl}/reset-password`, {
          email: this.emailForm.value.email
        })
      );
      this.submitted = true;
    } catch (error) {
      console.error('Erreur reset request:', error);
      const toast = await this.toastController.create({
        message: this.translate.instant('FORGOT_PASSWORD.ERROR'),
        duration: 3000,
        color: 'danger'
      });
      toast.present();
    } finally {
      this.isLoading = false;
    }
  }

  markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach(control => control.markAsTouched());
  }
}