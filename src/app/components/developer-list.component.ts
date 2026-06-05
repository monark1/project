// ─────────────────────────────────────────────────────────────────
// developer-list.component.ts — Developer list with search filtering.
//
// What:  Fetches /users from JSONPlaceholder via DeveloperService,
//        renders each as a developer-card, applies search filtering,
//        and emits the selected developer to the parent.
//
// Angular concepts demonstrated:
//   *ngFor + trackBy     — render cards efficiently, trackBy prevents
//                          unnecessary DOM re-creation.
//   *ngIf + else         — loading state while HTTP is pending.
//   ng-template          — #loadingTpl for the loading UI.
//   ng-container         — groups structural directives without adding DOM.
//   async pipe           — subscribes to Observable, auto-unsubscribes.
//   slice pipe           — shows first N cards for pagination.
//   activityFilter pipe  — filters list as user types.
//   [ngClass]            — highlights the selected card.
//   @Input()             — receives searchQuery from parent.
//   @Output()            — emits selected Developer to parent.
//   ng-content slots     — projects content into developer-card.
//
// Change Detection: Default
//   Receives filtered data frequently (search updates), so Default CD
//   ensures the view stays in sync without manual intervention.
// ─────────────────────────────────────────────────────────────────

import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable } from 'rxjs';
import { Developer } from '../models/models';
import { DeveloperService } from '../services/developer.service';
import { DeveloperCardComponent } from './developer-card.component';
import { ActivityFilterPipe } from '../pipes/activity-filter.pipe';

@Component({
  selector: 'app-developer-list',
  standalone: true,

  // Import everything this component uses in its template.
  // CommonModule: *ngIf, *ngFor, async pipe, slice pipe, [ngClass].
  // DeveloperCardComponent: the card rendered for each developer.
  // ActivityFilterPipe: impure pipe for filtering by search query.
  imports: [CommonModule, DeveloperCardComponent, ActivityFilterPipe],

  template: `
    <!-- ═══════════════════════════════════════════════════════
         Main container for the developer list.
         Uses *ngIf with async pipe to handle the Observable lifecycle.
         ═══════════════════════════════════════════════════════ -->

    <!-- ng-container: applies *ngIf WITHOUT adding a DOM element.
         Without ng-container, we'd need a <div *ngIf=...> which adds
         an unwanted wrapper node to the DOM tree.

         async pipe: subscribes to the developers$ Observable.
         Returns the emitted value (Developer[]) and assigns it to
         the template variable 'developers' via 'as developers'.
         When the component is destroyed, async pipe auto-unsubscribes.
         No manual .subscribe() or .unsubscribe() needed.

         else loadingTpl: if the Observable hasn't emitted yet (HTTP pending),
         render the #loadingTpl ng-template instead. -->
    <ng-container *ngIf="developers$ | async as developers; else loadingTpl">

      <div class="list-header">
        <h3>Developers</h3>
        <span class="dev-count">{{ (developers | activityFilter:searchQuery).length }} found</span>
      </div>

      <div class="list-container">
        <!-- ng-container: wraps *ngFor without adding a DOM element.
             This keeps the card layout clean — no extra <div> between
             the list container and each card.

             *ngFor: iterates over the filtered and sliced array.
             Pipeline: developers → activityFilter (search) → slice (pagination).

             activityFilter pipe: impure pipe that filters by searchQuery.
             It re-runs on EVERY CD cycle (impure) to catch array mutations.

             slice pipe: built-in Angular pipe. slice:0:pageSize takes
             the first pageSize items — creates a pagination effect.

             trackBy: trackById — Angular uses the returned ID to track
             which DOM elements correspond to which data items.
             Without trackBy, changing the array re-creates ALL DOM elements.
             With trackBy, Angular reuses existing elements and only
             creates/destroys what actually changed. -->
        <ng-container *ngFor="
          let dev of developers | activityFilter:searchQuery | slice:0:pageSize;
          trackBy: trackById">

          <!-- app-developer-card: our custom OnPush component.
               [developer]="dev" — property binding passes the Developer object.
               [isSelected] — property binding passes a boolean expression.
               (selected)="onSelect($event)" — event binding listens to @Output. -->
          <app-developer-card
            [developer]="dev"
            [isSelected]="dev.id === selectedId"
            (selected)="onSelect($event)">

            <!-- ng-content DEFAULT SLOT: this goes into the card's
                 <ng-content></ng-content> (no select attribute).
                 We project the developer's username here. -->
            <span class="dev-username">@{{ dev.username }}</span>

            <!-- ng-content NAMED SLOT: this goes into the card's
                 <ng-content select="[slot=actions]"></ng-content>.
                 The slot="actions" attribute tells Angular which
                 ng-content to project into.
                 $event.stopPropagation() prevents the card click from firing. -->
            <button slot="actions"
                    class="view-btn"
                    (click)="onSelect(dev); $event.stopPropagation()">
              View Profile
            </button>

          </app-developer-card>
        </ng-container>
      </div>

      <!-- Load More button — increases pageSize to show more cards.
           *ngIf: only show when there are more items to display. -->
      <button class="load-more-btn"
              *ngIf="(developers | activityFilter:searchQuery).length > pageSize"
              (click)="loadMore()">
        Load more ({{ (developers | activityFilter:searchQuery).length - pageSize }} remaining)
      </button>

    </ng-container>

    <!-- ng-template: defines a template block that is NOT rendered by default.
         It's only rendered when referenced — here by *ngIf's else clause.
         This is Angular's way of defining "lazy" template fragments
         that can be conditionally rendered. -->
    <ng-template #loadingTpl>
      <div class="loading-state">
        <div class="loading-spinner"></div>
        <p>Loading developers...</p>
      </div>
    </ng-template>
  `,

  styles: [`
    :host { display: flex; flex-direction: column; height: 100%; overflow: hidden; }
    .list-header { display: flex; justify-content: space-between; align-items: center; padding: 10px; border-bottom: 1px solid #ccc; }
    .list-header h3 { font-size: 0.9rem; }
    .dev-count { font-size: 0.75rem; color: #999; }
    .list-container { flex: 1; overflow-y: auto; padding: 6px; }
    .dev-username { font-size: 0.75rem; color: #888; }
    .view-btn { font-size: 0.7rem; padding: 2px 6px; }
    .load-more-btn { margin: 6px; padding: 6px; border: 1px dashed #ccc; background: #fff; font-size: 0.8rem; color: #666; }
    .loading-state { display: flex; flex-direction: column; align-items: center; padding: 40px; color: #999; gap: 8px; }
  `]
})
export class DeveloperListComponent implements OnInit {

  // ── @Input() searchQuery — received from AppComponent ──
  // The parent binds it: [searchQuery]="searchQuery"
  // When the user types in the search input (two-way bound via ngModel
  // in the parent), this value updates automatically.
  // The activityFilter pipe uses this to filter the developer list.
  @Input() searchQuery = '';

  // ── @Output() developerSelected — emits to AppComponent ──
  // When a card is clicked, we emit the Developer object.
  // The parent listens: (developerSelected)="onDeveloperSelected($event)"
  @Output() developerSelected = new EventEmitter<Developer>();

  // ── Observable stream of developers ──
  // Assigned in ngOnInit from the service's HTTP call.
  // Used in template with async pipe: *ngIf="developers$ | async as developers"
  // The async pipe handles subscribe/unsubscribe automatically.
  developers$!: Observable<Developer[]>;

  // ── Pagination: how many cards to show ──
  // slice:0:pageSize in the template limits visible cards.
  pageSize = 5;

  // ── Currently selected developer's ID ──
  // Used by [isSelected]="dev.id === selectedId" to highlight the active card.
  selectedId: number | null = null;

  // ── Inject DeveloperService for HTTP calls ──
  constructor(private devService: DeveloperService) {}

  // ── ngOnInit: fetch developers ──
  // We assign the Observable here (not in constructor) because
  // this is the standard Angular pattern — initialisation logic in ngOnInit.
  ngOnInit(): void {
    // getDevelopers() returns Observable<Developer[]>.
    // Nothing happens here — the Observable is LAZY.
    // The async pipe in the template will subscribe and trigger the HTTP call.
    this.developers$ = this.devService.getDevelopers();
  }

  // ── trackById: performance optimisation for *ngFor ──
  // Returns the developer's unique ID so Angular can track DOM elements.
  // console.log proves it runs per item, not per render cycle.
  // Without trackBy, Angular destroys ALL DOM elements and re-creates them
  // on every change — even if the data is the same.
  trackById(index: number, dev: Developer): number {
    console.log('trackBy:', dev.id, dev.name);
    return dev.id;
  }

  // ── onSelect: handles card selection ──
  // Called by (selected)="onSelect($event)" from the card component.
  // Updates the local selectedId for visual highlighting,
  // then emits the developer to the parent for the detail panel.
  onSelect(dev: Developer): void {
    this.selectedId = dev.id;
    // Emit to parent — parent passes the developer to the detail component.
    this.developerSelected.emit(dev);
  }

  // ── loadMore: increases pageSize for pagination ──
  // The slice pipe in the template uses pageSize as the end index.
  // Increasing it shows more cards without refetching from the API.
  loadMore(): void {
    this.pageSize += 5;
  }
}
