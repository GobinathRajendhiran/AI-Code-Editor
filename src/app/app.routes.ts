import { Routes } from '@angular/router';
import { Login } from './auth/login/login';
import { Signup } from './auth/signup/signup';
import { Questions } from './questions/questions';
import { Editor } from './editor/editor';

export const routes: Routes = [
    // auth components
    {path: 'login', component: Login},
    {path: 'signup', component: Signup},

    // app components
    {path: 'questions', component: Questions},
    {path: 'editor', component: Editor}
];
