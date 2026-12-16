import { Component, OnDestroy, signal } from '@angular/core';
// import { Editor } from "./editor/editor";
// import { Questions } from "./questions/questions";
import { RouterOutlet } from '@angular/router';
import { Subscription } from 'rxjs';
import { AppAlert, Common } from './services/common/common';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnDestroy {
  readonly alerts = signal<AppAlert[]>([]);

  private readonly alertSubscription: Subscription;
  private dismissTimeout: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly common: Common) {
    this.alertSubscription = this.common.alert$.subscribe((alert) => {
      if (this.dismissTimeout !== undefined) {
        clearTimeout(this.dismissTimeout);
      }

      this.alerts.set([alert]);
      this.dismissTimeout = setTimeout(() => this.dismissAlert(), 5000);
    });
  }

  dismissAlert(): void {
    if (this.dismissTimeout !== undefined) {
      clearTimeout(this.dismissTimeout);
      this.dismissTimeout = undefined;
    }

    this.alerts.set([]);
  }

  ngOnDestroy(): void {
    this.alertSubscription.unsubscribe();
    this.dismissAlert();
  }
}
