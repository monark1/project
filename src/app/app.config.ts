// ─────────────────────────────────────────────────────────────────
// app.config.ts — Application-wide configuration for standalone setup.
//
// What:  Replaces NgModule for providing application-wide services.
//        bootstrapApplication(AppComponent, appConfig) in main.ts
//        uses this config to register global providers.
//
// Angular concept: ApplicationConfig, provider functions.
//
// provideHttpClient() makes HttpClient available for injection
// in any service or component via Angular's DI system.
// Without this, injecting HttpClient would throw a NullInjectorError.
// ─────────────────────────────────────────────────────────────────

import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';

export const appConfig: ApplicationConfig = {
  providers: [
    // Provides global error listeners for unhandled errors and rejections.
    provideBrowserGlobalErrorListeners()
  ]
};
