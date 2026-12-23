import { isPlatformBrowser } from '@angular/common';
import { HttpInterceptorFn } from '@angular/common/http';
import { inject, PLATFORM_ID } from '@angular/core';
import { catchError, throwError } from 'rxjs';

export const httpInterceptor: HttpInterceptorFn = (req, next) => {
  const accessToken = isPlatformBrowser(inject(PLATFORM_ID)) ? localStorage.getItem('accessToken') : null;
  const access = accessToken ? JSON.parse(accessToken) : null;

  const request = access ? req.clone({ setHeaders: { Authorization: `Bearer ${access}` } }) : req;

  return next(request).pipe(
    catchError((error) => {
      if(error.status == '401') {
        console.log('UN AUTHORIZED');
      }

      return throwError(() => error);
    })
  );
};
