import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';

export type AlertType = 'success' | 'warning' | 'failure';

export interface AppAlert {
  id: number;
  statusCode: number;
  message: string;
  type: AlertType;
}

@Injectable({
  providedIn: 'root',
})
export class Common {
  private readonly alertSubject = new Subject<AppAlert>();
  private nextAlertId = 0;

  readonly alert$: Observable<AppAlert> = this.alertSubject.asObservable();

  showAlert(statusCode: number, message: string): void {
    const type: AlertType =
      statusCode >= 200 && statusCode < 300
        ? 'success'
        : statusCode >= 300 && statusCode < 500
          ? 'warning'
          : 'failure';

    this.alertSubject.next({
      id: this.nextAlertId++,
      statusCode,
      message,
      type,
    });
  }
}
