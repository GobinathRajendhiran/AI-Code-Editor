import { Routes } from '@angular/router';
import { Login } from './auth/login/login';
import { Signup } from './auth/signup/signup';
import { Questions } from './questions/questions';
import { Editor } from './editor/editor';
import { CreateQuestions } from './create-questions/create-questions';

export const routes: Routes = [
    // auth components
    {path: 'login', component: Login},
    {path: 'signup', component: Signup},

    // app components
    {path: 'questions', component: Questions},
    {path: 'create-questions', component: CreateQuestions},
    {path: 'editor', component: Editor}
];
