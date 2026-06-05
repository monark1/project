// ─────────────────────────────────────────────────────────────────
// notification.service.ts — Notification generator service.
//
// What:  Generates fake notifications every 5 seconds using setInterval.
//        Maintains an accumulated list of all notifications.
//        Components subscribe to the notifications$ observable
//        and use the async pipe to render them.
//
// Angular concepts:
//   Subject<Notification> — unlike BehaviorSubject, a Subject does NOT
//        replay the last value to new subscribers. It only emits
//        FUTURE values. Good for fire-and-forget events like notifications.
//        New subscribers start with an empty slate.
//
//   BehaviorSubject<Notification[]> — holds the FULL list of notifications.
//        New subscribers get the current list immediately.
//
//   setInterval — native browser timer that fires OUTSIDE Angular's zone.
//        When the interval callback pushes to a Subject that an async pipe
//        subscribes to, Angular's change detection is triggered.
//        This tests the async pipe + OnPush interaction.
//
//   providedIn: 'root' — singleton, created once, shared everywhere.
//
// What breaks if you use BehaviorSubject for the event stream?
//        Nothing "breaks", but late subscribers would receive the
//        last notification they missed — which is misleading for events.
//        Subject is semantically correct for events.
// ─────────────────────────────────────────────────────────────────

import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { Notification } from '../models/models';

@Injectable({ providedIn: 'root' })
export class NotificationService {

  // ── Subject: emits individual notifications as they arrive ──
  // Subject (not BehaviorSubject) because:
  //   - We don't want to replay old notifications to new subscribers
  //   - Each notification is a one-time event, not persistent state
  // Private: only this service can emit new notifications.
  private source = new Subject<Notification>();

  // ── BehaviorSubject: holds the accumulated list ──
  // BehaviorSubject because:
  //   - Components need the FULL list on subscribe (not just the latest one)
  //   - The notification feed shows all notifications, not just the newest
  // Starts with empty array — no notifications at app launch.
  private notificationList$ = new BehaviorSubject<Notification[]>([]);

  // ── Public Observables — read-only views ──
  // Components subscribe to these. They cannot call .next() directly.

  // Single notification stream — used for toast/alerts if needed.
  latestNotification$: Observable<Notification> = this.source.asObservable();

  // Full list stream — used by notification-feed component with async pipe.
  notifications$: Observable<Notification[]> = this.notificationList$.asObservable();

  // ── Counter for generating unique IDs ──
  private idCounter = 0;

  private readonly devNames = [
    'Aarav Sharma', 'Vivaan Patel', 'Aditya Singh', 'Vihaan Kumar', 'Arjun Das',
    'Sai Reddy', 'Ayaan Gupta', 'Krishna Iyer', 'Ishaan Verma', 'Shaurya Mishra'
  ];

  // ── Notification templates per type ──
  private readonly templates: Record<Notification['type'], string[]> = {
    pr:     ['opened a pull request', 'merged a pull request', 'requested review on PR'],
    bug:    ['filed a bug report', 'resolved a critical bug', 'reopened an issue'],
    deploy: ['deployed to production', 'deployed to staging', 'rolled back a deploy'],
    commit: ['pushed 3 commits', 'pushed a hotfix', 'committed to main branch']
  };

  // ── Constructor: starts the notification timer ──
  // setInterval fires every 5 seconds completely outside Angular's awareness.
  // When this emits to a Subject that an async pipe subscribes to,
  // Angular's CD is triggered automatically — this is what tests
  // the async pipe + change detection interaction.
  constructor() {
    // Generate a notification every 5 seconds.
    // This runs in the background for the entire app lifetime.
    // Since this is a root-level singleton, we don't clean it up —
    // it lives as long as the app does.
    setInterval(() => {
      // Generate a new notification and emit it.
      const notification = this.generate();

      // Emit to the single-event Subject (for components that only want the latest).
      this.source.next(notification);

      // Also add to the accumulated list (for the feed component).
      // We prepend (newest first) and cap at 50 to prevent memory growth.
      const currentList = this.notificationList$.getValue();
      this.notificationList$.next([notification, ...currentList].slice(0, 50));
    }, 55000);
  }

  // ─────────────────────────────────────────
  // markAsRead(id) — toggles a notification's read status.
  //
  // Creates a NEW array (map returns a new array) so that
  // BehaviorSubject emits a new reference, and any async pipe
  // re-renders the list. If we mutated in place, OnPush
  // components would not detect the change.
  // ─────────────────────────────────────────
  markAsRead(id: number): void {
    const updated = this.notificationList$.getValue().map(n =>
      n.id === id ? { ...n, read: true } : n
    );
    this.notificationList$.next(updated);
  }

  // ─────────────────────────────────────────
  // clearAll() — removes all notifications.
  //
  // Emits a new empty array to the BehaviorSubject.
  // All subscribers (async pipes) will re-render with empty state.
  // ─────────────────────────────────────────
  clearAll(): void {
    this.notificationList$.next([]);
  }

  // ─────────────────────────────────────────
  // generate() — creates a random fake notification.
  //
  // Private helper called by the setInterval callback.
  // Picks a random type, developer name, and message template.
  // ─────────────────────────────────────────
  private generate(): Notification {
    // Pick a random notification type.
    const types: Notification['type'][] = ['pr', 'bug', 'deploy', 'commit'];
    const type = types[Math.floor(Math.random() * types.length)];

    // Pick a random developer name.
    const devName = this.devNames[Math.floor(Math.random() * this.devNames.length)];

    // Pick a random message template for this type.
    const messages = this.templates[type];
    const message = messages[Math.floor(Math.random() * messages.length)];

    // Increment counter for a unique ID.
    this.idCounter++;

    return {
      id: this.idCounter,
      type,
      message: `${devName} ${message}`,
      timestamp: new Date(),
      read: false,
      developerName: devName
    };
  }
}
