// ─────────────────────────────────────────────────────────────────
// notification-feed.component.ts — Live notification feed.
//
// What:  Displays a real-time stream of notifications (PR merged,
//        bug filed, deploy, commit) that arrive every 5 seconds
//        from NotificationService's setInterval.
//
// Angular concepts demonstrated:
//   async pipe         — subscribes to notifications$ Observable,
//                        auto-unsubscribes on component destroy.
//   ng-template        — #emptyState rendered when list is empty.
//   ng-container       — groups elements without adding a DOM node.
//   *ngFor + trackBy   — renders notification items efficiently.
//   *ngSwitch          — picks different icon per notification type.
//   [ngClass]          — applies 'read' or 'unread' CSS class.
//   timeAgo pipe       — transforms timestamp to "3 min ago".
//   (click)            — event binding for mark-as-read and clear-all.
//
// Change Detection: Default strategy.
//   New notifications arrive constantly from setInterval — Default CD
//   ensures the view always stays in sync without manual intervention.
// ─────────────────────────────────────────────────────────────────

import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationService } from '../services/notification.service';
import { TimeAgoPipe } from '../pipes/time-ago.pipe';
import { Notification } from '../models/models';

@Component({
  selector: 'app-notification-feed',
  standalone: true,

  // Import only what this component actually uses in its template.
  // CommonModule provides *ngIf, *ngFor, *ngSwitch, [ngClass], async pipe.
  // TimeAgoPipe is our custom pure pipe for relative timestamps.
  imports: [CommonModule, TimeAgoPipe],

  // ── Inline template — keeps everything in one file for learning ──
  template: `
    <!-- Section header with notification count and clear-all button -->
    <div class="feed-header">
      <h3>
        <!-- Interpolation: displays static text -->
        [Notifications]

        <!-- *ngIf with async pipe: only show badge when notifications exist.
             The async pipe subscribes to the Observable and returns the
             current value. Angular auto-unsubscribes when this component
             is destroyed — no manual cleanup needed. -->
        <span class="badge"
              *ngIf="(notificationService.notifications$ | async)?.length as count">
          {{ count }}
        </span>
      </h3>

      <!-- Event binding: (click) calls clearAll() when button is clicked.
           Angular calls the method on this component instance. -->
      <button class="clear-btn" (click)="clearAll()">Clear all</button>
    </div>

    <!-- Main notification list.
         *ngIf with async pipe + else: if the observable has items, render them.
         If not, render the #emptyState ng-template instead. -->
    <div class="feed-list"
         *ngIf="(notificationService.notifications$ | async) as notifications; else emptyState">

      <!-- Inner *ngIf: show empty state if array exists but is empty -->
      <ng-container *ngIf="notifications.length > 0; else emptyState">

        <!-- *ngFor: iterates over the notifications array.
             trackBy: trackById — Angular uses the return value (notification.id)
             to track which DOM elements correspond to which data items.
             Without trackBy, Angular destroys and re-creates ALL DOM elements
             on every change. With trackBy, it only updates changed items. -->
        <div class="notification-item"
             *ngFor="let notif of notifications; trackBy: trackById"
             [ngClass]="{
               'unread': !notif.read,
               'read': notif.read
             }"
             (click)="markAsRead(notif)">

          <!-- *ngSwitch: renders different icon based on notification type.
               This is Angular's equivalent of a switch/case statement in templates.
               [ngSwitch]="notif.type" sets the expression to match against.
               *ngSwitchCase="'pr'" renders when type === 'pr'.
               *ngSwitchDefault renders if no case matches. -->
          <div class="notif-icon" [ngSwitch]="notif.type">
            <span *ngSwitchCase="'pr'" class="icon icon-pr">[PR]</span>
            <span *ngSwitchCase="'bug'" class="icon icon-bug">[BUG]</span>
            <span *ngSwitchCase="'deploy'" class="icon icon-deploy">[DEPLOY]</span>
            <span *ngSwitchCase="'commit'" class="icon icon-commit">[COMMIT]</span>
            <span *ngSwitchDefault class="icon">[INFO]</span>
          </div>

          <div class="notif-content">
            <!-- Interpolation: displays the notification message -->
            <p class="notif-message">{{ notif.message }}</p>

            <!-- timeAgo pipe: transforms the Date into "3 min ago".
                 This is a pure pipe — only re-runs when the timestamp
                 value changes (which is never, since timestamps are set once). -->
            <span class="notif-time">{{ notif.timestamp | timeAgo }}</span>
          </div>
        </div>

      </ng-container>
    </div>

    <!-- ng-template: defines a reusable template block.
         This is NOT rendered by default — it's only rendered when
         referenced by *ngIf's else clause (#emptyState).
         ng-template is Angular's way of defining "lazy" template fragments. -->
    <ng-template #emptyState>
      <div class="empty-state">
        <span class="empty-icon">[NO NOTIFICATIONS]</span>
        <p>No notifications yet</p>
        <p class="empty-hint">New notifications will appear here every 5 seconds</p>
      </div>
    </ng-template>
  `,

  styles: [`
    :host { display: flex; flex-direction: column; height: 100%; overflow: hidden; }
    .feed-header { display: flex; justify-content: space-between; align-items: center; padding: 10px; border-bottom: 1px solid #ccc; }
    .feed-header h3 { font-size: 0.9rem; display: flex; align-items: center; gap: 6px; }
    .badge { background: #333; color: #fff; font-size: 0.65rem; padding: 1px 5px; border-radius: 8px; }
    .clear-btn { font-size: 0.75rem; padding: 2px 6px; }
    .feed-list { flex: 1; overflow-y: auto; padding: 6px; }
    .notification-item { display: flex; gap: 6px; padding: 6px; cursor: pointer; border-left: 2px solid transparent; }
    .notification-item.unread { border-left-color: #333; }
    .notification-item.read { opacity: 0.5; }
    .notif-icon { font-size: 0.8rem; }
    .notif-content { flex: 1; }
    .notif-message { font-size: 0.8rem; }
    .notif-time { font-size: 0.7rem; color: #999; display: block; }
    .empty-state { display: flex; flex-direction: column; align-items: center; padding: 40px; color: #999; text-align: center; }
    .empty-icon { font-size: 1.5rem; margin-bottom: 6px; }
    .empty-hint { font-size: 0.75rem; margin-top: 4px; }
  `]
})
export class NotificationFeedComponent {

  // ── Inject NotificationService ──
  // Public so the template can access notificationService.notifications$ directly.
  // We could create a local variable, but making the service public
  // demonstrates that templates can access injected services.
  constructor(public notificationService: NotificationService) {}

  // ── trackById — performance optimization for *ngFor ──
  // Returns a unique identifier for each notification.
  // Angular uses this to determine which DOM elements to reuse vs re-create.
  // Without trackBy, Angular compares by object reference —
  // and since we create new arrays on each emission, ALL items would be
  // treated as "new" and re-created unnecessarily.
  trackById(index: number, notif: Notification): number {
    return notif.id;
  }

  // ── markAsRead — event handler for (click) ──
  // Delegates to the service which creates a new array reference
  // (via .map()) so the BehaviorSubject emits and the async pipe updates.
  markAsRead(notif: Notification): void {
    this.notificationService.markAsRead(notif.id);
  }

  // ── clearAll — event handler for the clear button ──
  // Delegates to the service which emits an empty array.
  clearAll(): void {
    this.notificationService.clearAll();
  }
}
