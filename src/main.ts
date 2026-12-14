import { bootstrapApplication } from '@angular/platform-browser';
import { provideServiceWorker } from '@angular/service-worker';
import { App } from './app/app';
declare const PWA: boolean;
bootstrapApplication(App, {
  providers: [
    provideServiceWorker('ngsw-worker.js', {
      enabled: PWA,
      registrationStrategy: 'registerImmediately',
    }),
  ],
});
