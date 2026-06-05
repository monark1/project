// ─────────────────────────────────────────────────────────────────
// developer.service.ts — Main data service for the DevPulse app.
//
// What:  Fetches developer profiles from JSONPlaceholder /users,
//        fetches todos per developer from /todos, and manages
//        the currently selected developer state.
//
// Angular concepts:
//   @Injectable({ providedIn: 'root' }) — singleton service, available
//        app-wide without being listed in any providers array.
//        Angular's DI creates exactly ONE instance shared by all consumers.
//
//   HttpClient — Angular's HTTP client, injected via constructor DI.
//        Returns Observable<T> (lazy — nothing happens until subscribed).
//        provideHttpClient() in app.config.ts makes this injectable.
//
//   BehaviorSubject — RxJS subject that HOLDS a current value.
//        New subscribers immediately receive the last emitted value.
//        Perfect for "current state" like the selected developer.
//        Compare with Subject which does NOT replay.
//
//   Observable — lazy, read-only stream. Components subscribe via
//        async pipe (auto-unsubscribes) or manual .subscribe() (must unsubscribe).
//
// What breaks if you remove providedIn: 'root'?
//        You'd have to manually add this to a providers array somewhere.
//        With standalone components (no NgModule), that means adding it
//        to bootstrapApplication() providers — less convenient.
// ─────────────────────────────────────────────────────────────────

import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { map } from 'rxjs/operators';
import { Developer, Todo } from '../models/models';

// providedIn: 'root' — Angular creates a single instance at the root injector.
// All components that inject DeveloperService get the SAME instance.
// This is what makes the selected developer state shared across components.
@Injectable({ providedIn: 'root' })
export class DeveloperService {

  // ── No external API used. Data is hardcoded locally. ──

  // ── BehaviorSubject: holds the currently selected developer ──
  // BehaviorSubject<Developer | null>(null) — starts with null (no selection).
  // BehaviorSubject vs Subject:
  //   BehaviorSubject: replays the LAST value to new subscribers immediately.
  //   Subject: does NOT replay — new subscribers only get FUTURE emissions.
  // We use BehaviorSubject because when a component subscribes later,
  // it needs to know who is currently selected RIGHT NOW.
  //
  // Private: only THIS service can call .next() to change the selection.
  // Components read via the public Observable below (read-only view).
  private selectedDev$ = new BehaviorSubject<Developer | null>(null);

  // ── Public Observable: read-only stream of the selected developer ──
  // .asObservable() hides the .next() method from consumers.
  // Components subscribe to this — they can READ but not WRITE.
  // This is a common pattern: private Subject, public Observable.
  currentDeveloper$: Observable<Developer | null> = this.selectedDev$.asObservable();

  // ── Colour palette for developer avatars ──
  // Each developer gets a unique colour for their avatar circle.
  private readonly avatarColors = [
  ];

  // ── Status options for random assignment ──
  private readonly statuses: ('online' | 'busy' | 'offline')[] = ['online', 'busy', 'offline'];

  // ── Constructor ──
  // No HttpClient needed as data is hardcoded locally.
  constructor() { }

  // ─────────────────────────────────────────
  // getDevelopers() — fetches /users and maps to Developer[].
  //
  // Returns Observable<Developer[]> — LAZY. Nothing happens until subscribed.
  // Components use the async pipe to subscribe (auto-unsubscribes on destroy).
  //
  // The map() operator transforms each JSONPlaceholder user into our
  // Developer interface, adding random runtime fields (stats, status).
  // ─────────────────────────────────────────
  getDevelopers(): Observable<Developer[]> {
    // Generate 10 mock users instead of fetching from API
    const mockUsers = Array.from({ length: 10 }, (_, i) => ({ id: i + 1 }));
    return of(mockUsers.map((user, index) => this.mapToDeveloper(user, index)));
  }

  // ─────────────────────────────────────────
  // getTodos(userId) — returns hardcoded todos for a specific developer.
  //
  // Called when a developer is selected, in the detail component's ngOnInit.
  // Returns Observable<Todo[]> — same lazy pattern as getDevelopers.
  // ─────────────────────────────────────────
  getTodos(userId: number): Observable<Todo[]> {
    const hardcodedTodos: Todo[] = [
      { userId, id: 1, title: 'Fix login bug', completed: false },
      { userId, id: 2, title: 'Update documentation', completed: true },
      { userId, id: 3, title: 'Review PRs', completed: false }
    ];
    return of(hardcodedTodos);
  }

  // ─────────────────────────────────────────
  // selectDeveloper(dev) — updates the selected developer.
  //
  // IMPORTANT: Uses spread { ...dev } to create a NEW object reference.
  // This is critical because OnPush components only re-render when
  // @Input references change. If we passed the same reference,
  // ngOnChanges would NOT fire and OnPush views would NOT update.
  //
  // The spread also demonstrates the difference between:
  //   - Reference change (spread) → ngOnChanges fires
  //   - Mutation (dev.status = 'busy') → only ngDoCheck catches it
  // ─────────────────────────────────────────
  selectDeveloper(dev: Developer): void {
    // Spread creates a NEW object. This triggers:
    //   1. BehaviorSubject emits new value to all subscribers
    //   2. @Input reference changes in child components
    //   3. ngOnChanges fires in child components
    //   4. OnPush components re-render
    this.selectedDev$.next({ ...dev });
  }

  // ─────────────────────────────────────────
  // mapToDeveloper() — transforms a JSONPlaceholder user into Developer.
  //
  // Private helper. Adds runtime fields that the API doesn't provide.
  // These fields make the dashboard feel like a real monitoring tool.
  // ─────────────────────────────────────────
  private mapToDeveloper(user: any, index: number): Developer {
    // ── Common Indian names mapped by ID ──
    const names = [
      'Aarav Sharma', 'Vivaan Patel', 'Aditya Singh', 'Vihaan Kumar', 'Arjun Das',
      'Sai Reddy', 'Ayaan Gupta', 'Krishna Iyer', 'Ishaan Verma', 'Shaurya Mishra'
    ];

    const baseName = names[index % names.length];
    const username = baseName.split(' ')[0].toLowerCase() + Math.floor(Math.random() * 100);

    return {
      // ── Fields from the API (mapped directly but overridden with Indian data) ──
      id: user.id,
      name: baseName,
      username: username,
      email: `${username}@gmail.com`,
      phone: `+91 98${Math.floor(Math.random() * 90000000 + 10000000)}`,
      website: `${username}.in`,

      // ── Flattened: API returns { name, catchPhrase, bs } ──
      company: 'W&H Group India',

      // ── Runtime fields: generated locally ──
      status: this.statuses[index % this.statuses.length],
      commits: Math.floor(Math.random() * 100) + 10,
      prs: Math.floor(Math.random() * 20) + 1,
      bugs: Math.floor(Math.random() * 15),
      lastActive: new Date(Date.now() - Math.floor(Math.random() * 3600000)),
      avatarColor: this.avatarColors[index % this.avatarColors.length]
    };
  }
}
