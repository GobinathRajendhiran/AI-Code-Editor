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
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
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
        localStorage.setItem('refresh_token', JSON.stringify(ele.refreshToken));
        localStorage.setItem('access_token', JSON.stringify(ele.accessToken));
        localStorage.setItem('user', JSON.stringify(ele.user));
        this.router.navigate(['/questions'])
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
