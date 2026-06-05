// ─────────────────────────────────────────────────────────────────
// main.ts — Application entry point.
//
// bootstrapApplication() replaces the old NgModule bootstrapping.
// It takes the root component and an optional config object.
// The config (appConfig) provides app-wide services like HttpClient.
//
// This is the FIRST code that runs when Angular starts.
// It creates the root injector, sets up change detection,
// and renders AppComponent into the <app-root> element in index.html.
// ─────────────────────────────────────────────────────────────────

import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app';

// bootstrapApplication: standalone equivalent of platformBrowserDynamic().bootstrapModule().
// AppComponent is the root component — it's rendered into <app-root> in index.html.
// appConfig provides global services (provideHttpClient, etc.) without NgModule.
bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error(err));
