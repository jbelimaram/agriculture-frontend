import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { TranslateModule } from '@ngx-translate/core';
import { AuthCallbackComponent } from './auth-callback.component';

@NgModule({
  declarations: [AuthCallbackComponent],
  imports: [
    CommonModule,
    IonicModule,
    TranslateModule
  ],
  exports: [AuthCallbackComponent]
})
export class AuthCallbackModule {}