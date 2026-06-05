// ─────────────────────────────────────────────────────────────────
// app.component.ts — Root shell component for the DevPulse dashboard.
//
// What:  Root layout with navbar (title, search, clock),
//        and a three-column grid (developer list | detail | notifications).
//        Manages global state: search query, selected developer.
//
// Angular concepts demonstrated:
//   Interpolation        →  {{ appTitle }}, {{ currentTime | date:'hh:mm:ss a' }}
//   Two-way binding      →  [(ngModel)]="searchQuery" on search input
//   *ngIf               →  show placeholder when no developer selected
//   date pipe            →  live clock in navbar
//   uppercase pipe       →  {{ appTitle | uppercase }}
//
// Change Detection: Default (root must always update)
//
// setInterval for live clock — must clearInterval in ngOnDestroy.
// ─────────────────────────────────────────────────────────────────

import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Developer } from './models/models';
import { DeveloperService } from './services/developer.service';
import { DeveloperListComponent } from './components/developer-list.component';
import { DeveloperDetailComponent } from './components/developer-detail.component';
import { NotificationFeedComponent } from './components/notification-feed.component';

@Component({
  // selector: 'app-root' — matches <app-root></app-root> in index.html.
  // This is the entry point component that Angular bootstraps first.
  selector: 'app-root',
  standalone: true,

  // Import all dependencies this component uses in its template.
  // CommonModule: *ngIf, date pipe, uppercase pipe.
  // FormsModule: [(ngModel)] for two-way binding on the search input.
  // Child components: the three panels of the dashboard.
  imports: [
    CommonModule,
    FormsModule,
    DeveloperListComponent,
    DeveloperDetailComponent,
    NotificationFeedComponent
  ],

  // External template and styles for the root component.
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class AppComponent implements OnInit, OnDestroy {

  // ── App title — used with interpolation and uppercase pipe ──
  // {{ appTitle }} → "DevPulse"
  // {{ appTitle | uppercase }} → "DEVPULSE"
  appTitle = 'DevPulse';

  // ── Live clock — updated every second via setInterval ──
  // Used with date pipe: {{ currentTime | date:'hh:mm:ss a' }}
  // The date pipe formats the Date object into a readable string.
  currentTime = new Date();

  // ── Timer reference — stored to clearInterval in ngOnDestroy ──
  // If we don't clear it, the timer runs forever even if the component
  // is somehow destroyed (e.g., in a testing scenario).
  private clockTimer: ReturnType<typeof setInterval> | null = null;

  // ── Search query — two-way bound with [(ngModel)] ──
  // [(ngModel)]="searchQuery" is syntactic sugar for:
  //   [ngModel]="searchQuery" (property binding: component → view)
  //   (ngModelChange)="searchQuery = $event" (event binding: view → component)
  // When the user types, searchQuery updates automatically in both directions.
  // This value is passed to developer-list via @Input: [searchQuery]="searchQuery"
  searchQuery = '';

  // ── Selected developer — shown in the detail panel ──
  // *ngIf="selectedDeveloper" controls whether to show the detail panel
  // or a "select a developer" placeholder.
  selectedDeveloper: Developer | null = null;

  // ── Inject DeveloperService for the selectDeveloper method ──
  constructor(private devService: DeveloperService) {}

  // ── ngOnInit: start the live clock ──
  // setInterval updates currentTime every second.
  // The date pipe in the template automatically re-formats on each CD cycle.
  ngOnInit(): void {
    this.clockTimer = setInterval(() => {
      this.currentTime = new Date();
    }, 1000);
  }

  // ── ngOnDestroy: clean up the clock timer ──
  // Without clearInterval, the timer runs forever = memory leak.
  ngOnDestroy(): void {
    if (this.clockTimer) {
      clearInterval(this.clockTimer);
    }
  }

  // ── onDeveloperSelected: handles developer selection from the list ──
  // Called by (developerSelected)="onDeveloperSelected($event)" from the list.
  // Updates selectedDeveloper and notifies the service.
  // The service uses spread { ...dev } to create a new reference,
  // which triggers ngOnChanges in the detail component.
  onDeveloperSelected(dev: Developer): void {
    this.selectedDeveloper = dev;
    this.devService.selectDeveloper(dev);
  }

  // ── onReplaceRequest: handles the "Replace Object" experiment ──
  // The detail component emits a new Developer object via @Output.
  // We set it as the selected developer — this creates a new @Input
  // reference, which triggers ngOnChanges in the detail component.
  onReplaceRequest(dev: Developer): void {
    this.selectedDeveloper = { ...dev };
  }
}
