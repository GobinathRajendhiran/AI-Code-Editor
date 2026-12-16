import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class Http {

  baseUrl: string = 'http://localhost:3000/';

  constructor(private http: HttpClient) {}

  createNewUser(payload: any) {
    console.log('payload', payload)
    return this.http.post(this.baseUrl + 'db/createNewUser', payload);
  }

  sendCredentials(cred: any) {
    return this.http.get(this.baseUrl + 'db/getToken' , {params: {cred: JSON.stringify(cred)}});
  }
}
