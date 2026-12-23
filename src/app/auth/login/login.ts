import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Http } from '../../services/http/http';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private fb = inject(FormBuilder);
  private router = inject(Router);

  submitted = false;

  constructor(private httpService: Http) {

  }

  form = this.fb.group({
    email: ['gobinathrajendhiran@gmail.com', [Validators.required, Validators.email]],
    password: ['12345678', [Validators.required, Validators.minLength(6)]],
    remember: [false],
  });

  get f() {
    return this.form.controls;
  }

  submit() {
    this.submitted = true;
    if (this.form.invalid) return;

    let tokenSubscription = this.httpService.sendCredentials(this.form.value).subscribe({
      next: (ele: any) => {
        console.log('login success', ele);
        localStorage.setItem('user', JSON.stringify(ele.user));
        localStorage.setItem('accessToken', JSON.stringify(ele.accessToken));
        localStorage.setItem('refreshToken', JSON.stringify(ele.refreshToken));
        const delay = Date.now() + this.httpService.accessExpiryTime;
        localStorage.setItem('nextRefreshTime', JSON.stringify(delay))
        this.httpService.refreshAPI();
        this.router.navigate(['/questions']);
      }, error: (err) => {
        console.log('error in login', err)
      }, complete : () => {
        console.log('Login complete')
        tokenSubscription.unsubscribe();
      }
    })
  }

  ssoLogin(provider: 'google' | 'github') {
    // TODO: trigger your OAuth flow
    console.log('SSO login with', provider);
  }
}
