// ─────────────────────────────────────────────────────────────────
// developer-card.component.ts — Reusable card for one developer.
//
// What:  Renders a single developer's info (name, company, status).
//        Used inside developer-list via *ngFor. Emits selection
//        events to the parent via @Output.
//
// Change Detection: OnPush
//   This component only needs to re-render when:
//   1. @Input() developer reference changes (parent passes a new object)
//   2. @Input() isSelected changes (user selects a different developer)
//   OnPush skips re-rendering when neither input has changed —
//   this is a significant performance win when the list is large.
//
// Angular concepts demonstrated:
//   @Input()              — receives data from parent component
//   @Output()             — emits events to parent component
//   ChangeDetectionStrategy.OnPush — only checks when inputs change
//   ng-content            — projects parent-defined content into slots
//   [ngClass]             — dynamic CSS classes based on status
//   [appHighlight]        — custom attribute directive for hover glow
//   Property binding      — [title]="developer.company"
//   Event binding         — (click)="onCardClick()"
// ─────────────────────────────────────────────────────────────────

import {
  Component,
  Input,
  Output,
  EventEmitter,
  ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Developer } from '../models/models';
import { HighlightDirective } from '../directives/highlight.directive';

@Component({
  selector: 'app-developer-card',
  standalone: true,

  // Import CommonModule for [ngClass] and HighlightDirective for [appHighlight].
  // Each standalone component imports exactly what it uses — no more, no less.
  imports: [CommonModule, HighlightDirective],

  // ── OnPush: Angular only checks this component when: ──
  //   1. An @Input() reference changes (not mutation — reference!)
  //   2. An event (click, etc.) originates FROM this component
  //   3. An Observable bound via async pipe emits
  //   4. Manually called markForCheck() or detectChanges()
  // This means if the parent mutates developer.status directly,
  // this component will NOT update — only ngDoCheck in the parent
  // would catch that mutation.
  changeDetection: ChangeDetectionStrategy.OnPush,

  template: `
    <!-- [ngClass]: dynamically applies CSS classes based on component state.
         'card-online' / 'card-busy' / 'card-offline' — status indicator.
         'card-selected' — highlights the currently selected developer.
         Angular evaluates this expression on every CD check. -->
    <div class="card"
         [ngClass]="statusClass"
         (click)="onCardClick()"
         [appHighlight]="developer.avatarColor"
         [title]="developer.company">

      <div class="card-header">
        <!-- Avatar circle with the developer's first initial.
             [ngStyle] sets the background colour dynamically.
             Interpolation {{ developer.name[0] }} extracts the first character. -->
        <div class="avatar"
             [ngStyle]="{ 'background-color': developer.avatarColor }">
          {{ developer.name[0] }}
        </div>

        <div class="card-info">
          <!-- Interpolation: displays the developer's name -->
          <h3 class="card-name">{{ developer.name }}</h3>

          <!-- Property binding: [title] sets the native HTML title attribute.
               This shows a tooltip on hover with the full company name. -->
          <span class="card-company">{{ developer.company }}</span>
        </div>

        <!-- Status dot — colour set via [ngClass] based on developer.status -->
        <div class="status-dot"
             [ngClass]="'dot-' + developer.status">
        </div>
      </div>

      <!-- ng-content: DEFAULT SLOT.
           The parent component can project any HTML into this slot.
           Whatever the parent puts between <app-developer-card> tags
           (without a slot attribute) appears here.
           This is Angular's equivalent of React's children prop.
           If the parent doesn't project anything, this div is empty. -->
      <div class="card-body">
        <ng-content></ng-content>
      </div>

      <!-- ng-content: NAMED SLOT with select="[slot=actions]".
           The parent targets this slot by adding slot="actions" to their content:
             <button slot="actions">View</button>
           The select attribute uses a CSS selector to match projected content.
           This allows multiple distinct slots in one component. -->
      <div class="card-footer">
        <ng-content select="[slot=actions]"></ng-content>
      </div>

      <!-- Stats bar — shows commits, PRs, bugs inline -->
      <div class="card-stats">
        <span class="stat">
          <span class="stat-icon">[C]</span> {{ developer.commits }}
        </span>
        <span class="stat">
          <span class="stat-icon">[PR]</span> {{ developer.prs }}
        </span>
        <span class="stat">
          <span class="stat-icon">[B]</span> {{ developer.bugs }}
        </span>
      </div>
    </div>
  `,

  styles: [`
    :host { display: block; }
    .card { border: 1px solid #ccc; padding: 10px; cursor: pointer; margin-bottom: 6px; }
    .card-selected { border-color: #333; background: #f0f7ff; }
    .card-header { display: flex; align-items: center; gap: 8px; }
    .avatar { width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 0.85rem; color: #fff; }
    .card-info { flex: 1; }
    .card-name { font-size: 0.85rem; font-weight: bold; }
    .card-company { font-size: 0.75rem; color: #888; display: block; }
    .status-dot { width: 8px; height: 8px; border-radius: 50%; }
    .dot-online { background: green; }
    .dot-busy { background: orange; }
    .dot-offline { background: gray; }
    .card-body { margin-top: 4px; font-size: 0.8rem; color: #666; }
    .card-body:empty { display: none; }
    .card-footer { margin-top: 4px; }
    .card-footer:empty { display: none; }
    .card-stats { display: flex; gap: 10px; margin-top: 6px; padding-top: 6px; border-top: 1px solid #eee; font-size: 0.75rem; color: #666; }
  `]
})
export class DeveloperCardComponent {

  // ── @Input() developer — receives the Developer object from the parent ──
  // The parent binds it like: [developer]="dev"
  // When the parent passes a NEW reference (spread operator), Angular's CD
  // detects the change and re-checks this OnPush component.
  // When the parent MUTATES the same reference (dev.status = 'busy'),
  // OnPush does NOT detect it — only ngDoCheck in the parent would catch it.
  @Input() developer!: Developer;

  // ── @Input() isSelected — whether this card is the currently selected one ──
  // Primitive boolean — changes are detected by value comparison.
  // Used by [ngClass] to apply the 'card-selected' CSS class.
  @Input() isSelected = false;

  // ── @Output() selected — emits the developer when this card is clicked ──
  // EventEmitter is Angular's built-in event mechanism for child→parent communication.
  // The parent listens with: (selected)="onSelect($event)"
  // $event contains the Developer object emitted by this component.
  @Output() selected = new EventEmitter<Developer>();

  // ── Computed property for [ngClass] ──
  // Returns an object where keys are CSS class names and values are booleans.
  // Angular applies classes whose values are truthy.
  get statusClass(): Record<string, boolean> {
    return {
      'card-selected': this.isSelected,
      ['card-' + this.developer.status]: true
    };
  }

  // ── Click handler — emits the developer to the parent ──
  // Called by (click)="onCardClick()" in the template.
  // Because this is an event originating from this component,
  // Angular will run CD on this OnPush component even without input changes.
  onCardClick(): void {
    // Emit the developer object to the parent via @Output.
    // The parent's event handler receives this as $event.
    this.selected.emit(this.developer);
  }
}
