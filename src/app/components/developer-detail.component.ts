// ─────────────────────────────────────────────────────────────────
// developer-detail.component.ts — ★ ALL LIFECYCLE HOOKS LIVE HERE ★
//
// What:  Shows the full profile of the selected developer.
//        Fetches their todos. Has a live "active X sec ago" counter.
//        Displays every lifecycle hook firing visually on screen.
//        Includes CD controls (detach/reattach/markForCheck/detectChanges).
//        Includes ngOnChanges vs ngDoCheck experiment buttons.
//
// Change Detection: OnPush
//   Heavy component — we only want updates when:
//   1. @Input() developer reference changes (new selection)
//   2. We manually trigger via markForCheck() or detectChanges()
//   3. An event originates from this component (button clicks)
//
// This is the MOST IMPORTANT component for learning Angular internals.
// Every lifecycle hook has a real, justified reason to exist here.
// ─────────────────────────────────────────────────────────────────

import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  OnInit,
  DoCheck,
  AfterContentInit,
  AfterContentChecked,
  AfterViewInit,
  AfterViewChecked,
  OnDestroy,
  SimpleChanges,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  ViewChild,
  ElementRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { Developer, Todo, Notification } from '../models/models';
import { DeveloperService } from '../services/developer.service';
import { NotificationService } from '../services/notification.service';

// ── Interface for lifecycle log entries shown in the UI ──
interface LifecycleEntry {
  hook: string;      // e.g. 'constructor', 'ngOnChanges'
  detail: string;    // e.g. 'Monark → Aman'
  cssClass: string;  // e.g. 'hook-onchanges' for coloured display
  timestamp: Date;
}

@Component({
  selector: 'app-developer-detail',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,

  template: `
    <div class="detail-container">

      <!-- ═══════════════════════════════════════════════════════
           SECTION 1: Developer Profile Header
           ═══════════════════════════════════════════════════════ -->
      <div class="profile-header">
        <div class="avatar"
             [ngStyle]="{ 'background-color': developer.avatarColor }">
          {{ developer.name[0] }}
        </div>
        <div style="flex:1;">
          <h2>{{ developer.name }}</h2>
          <span>{{ developer.email }}</span>
          <span [ngClass]="'status-' + developer.status">
            * {{ developer.status | uppercase }}
          </span>
        </div>
        <div>
          <span>{{ developer.phone }}</span>
          <span>{{ developer.website }}</span>
          <span>{{ developer.company }}</span>
        </div>
      </div>

      <!-- ═══════════════════════════════════════════════════════
           SECTION 2: Live Stats
           ═══════════════════════════════════════════════════════ -->
      <div class="stats-row" #statsBars>
        <div class="stat-box"><strong>{{ developer.commits }}</strong><small>Commits</small></div>
        <div class="stat-box"><strong>{{ developer.prs }}</strong><small>PRs</small></div>
        <div class="stat-box"><strong>{{ developer.bugs }}</strong><small>Bugs</small></div>
        <div class="stat-box"><strong>{{ secondsSinceActive }}s</strong><small>Active</small></div>
      </div>

      <!-- ═══════════════════════════════════════════════════════
           SECTION 3: Lifecycle Hook Log Panel
           Shows which hooks have fired and in what order.
           This is the key learning panel for understanding
           Angular's component lifecycle.
           ═══════════════════════════════════════════════════════ -->
      <div class="box">
        <h4>[Log] Lifecycle Hook Log <button (click)="clearLog()">Clear</button></h4>
        <div class="log-list">
          <div *ngFor="let entry of lifecycleLog; let i = index; trackBy: trackLogEntry"
               [ngClass]="entry.cssClass">
            + <strong>{{ entry.hook }}</strong> — {{ entry.detail }}
          </div>
          <div *ngIf="lifecycleLog.length === 0" style="color:#999;">No hooks fired yet</div>
        </div>
        <p class="info">
          ngDoCheck: {{ doCheckCount }} |
          AfterContentChecked: {{ contentCheckedCount }} |
          AfterViewChecked: {{ viewCheckedCount }}
        </p>
      </div>

      <!-- ═══════════════════════════════════════════════════════
           SECTION 4: Change Detection Controls
           Lets the user manipulate CD strategy from the browser.
           ═══════════════════════════════════════════════════════ -->
      <div class="box">
        <h4>[Control] Change Detection Control
          <span [ngClass]="isDetached ? 'strategy-detached' : 'strategy-active'">
            {{ isDetached ? '[Frozen] Detached' : '[Active] OnPush' }}
          </span>
        </h4>
        <!-- Each button demonstrates a different CD API method -->
        <div class="btn-row">
          <button (click)="detachCD()" [disabled]="isDetached">Detach</button>
          <button (click)="reattachCD()" [disabled]="!isDetached">Reattach</button>
          <button (click)="manualMarkForCheck()">markForCheck()</button>
          <button (click)="manualDetectChanges()">detectChanges()</button>
        </div>
        <p class="info">Checks: {{ checkCount }} | Last: {{ lastCheckedAt | date:'HH:mm:ss' }}</p>
      </div>

      <!-- ═══════════════════════════════════════════════════════
           SECTION 5: ngOnChanges vs ngDoCheck Experiment
           Two buttons that demonstrate the fundamental difference
           between reference changes and mutations.
           ═══════════════════════════════════════════════════════ -->
      <div class="box">
        <h4>[Experiment] ngOnChanges vs ngDoCheck</h4>
        <div class="btn-row">
          <button (click)="replaceObject()">Replace Object</button>
          <button (click)="mutateProperty()">Mutate Property</button>
        </div>
        <p class="info">
          ngOnChanges: {{ onChangesCount }} |
          ngDoCheck: {{ doCheckCount }} |
          Caught by: {{ lastCaughtBy }}
        </p>
      </div>

      <!-- ═══════════════════════════════════════════════════════
           SECTION 6: Todos / Activity List
           ═══════════════════════════════════════════════════════ -->
      <div class="box">
        <h4>[Todos] Activity Items</h4>
        <div #activityList>
          <div *ngIf="todosLoading" style="color:#999;">Loading...</div>
          <div *ngIf="todosError" style="color:red;">{{ todosError }}</div>
          <div *ngFor="let todo of todos; trackBy: trackTodoById"
               [ngClass]="{ 'done': todo.completed }"
               style="padding:2px 0; font-size:0.85rem;">
            {{ todo.completed ? '[Done]' : '[Pending]' }} {{ todo.title }}
          </div>
        </div>
      </div>

    </div>
  `,

  styles: [`
    :host { display: block; height: 100%; overflow-y: auto; }
    .detail-container { padding: 15px; }
    .profile-header { display: flex; gap: 1px; border-bottom: 1px solid #ccc; padding-bottom: 1px; margin-bottom: 5px; }
    .profile-header span { display: block; font-size: 0.8rem; color: #555; }
    .profile-header h2 { font-size: 1rem; margin: 0; }
    .avatar { width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; color: #fdd7d7; }
    .status-online { color: green; }
    .status-busy { color: orange; }
    .status-offline { color: gray; }
    .stats-row { display: grid; grid-template-columns: repeat(4,1fr); gap: 6px; margin-bottom: 10px; opacity: 0; transition: opacity 0.5s; }
    .stat-box { border: 1px solid #ccc; padding: 6px; text-align: center; }
    .stat-box strong { display: block; font-size: 1.1rem; }
    .stat-box small { font-size: 0.65rem; color: #888; text-transform: uppercase; }
    .box { border: 1px solid #ccc; padding: 8px; margin-bottom: 8px; }
    .box h4 { margin: 0 0 6px; font-size: 0.85rem; display: flex; justify-content: space-between; align-items: center; }
    .log-list { font-size: 0.8rem; max-height: 150px; overflow-y: auto; }
    .log-list div { padding: 2px 0; }
    .info { font-size: 0.75rem; color: #555; margin: 6px 0 0; }
    .btn-row { display: flex; gap: 4px; flex-wrap: wrap; margin-bottom: 4px; }
    .btn-row button { font-size: 0.75rem; }
    .done { opacity: 0.5; text-decoration: line-through; }
  `]
})
export class DeveloperDetailComponent implements
  OnChanges, OnInit, DoCheck, AfterContentInit,
  AfterContentChecked, AfterViewInit, AfterViewChecked, OnDestroy {

  // ══════════════════════════════════════════════════════════════
  // @Input and @Output
  // ══════════════════════════════════════════════════════════════

  // @Input() developer — the selected Developer object from the parent.
  // When the parent passes a NEW reference (via spread), ngOnChanges fires.
  // When the parent MUTATES the existing reference, only ngDoCheck catches it.
  @Input() developer!: Developer;

  // @Output for the experiment — emits when "Replace Object" is clicked.
  // The parent should handle this by passing a new reference back via @Input.
  @Output() replaceRequest = new EventEmitter<Developer>();

  // ══════════════════════════════════════════════════════════════
  // @ViewChild — DOM references
  // ══════════════════════════════════════════════════════════════

  // @ViewChild queries the template for elements with #statsBars and #activityList.
  // These are UNDEFINED until ngAfterViewInit — that's why we read them there, not in ngOnInit.
  // What breaks if you read @ViewChild in ngOnInit? → undefined, because the DOM isn't rendered yet.
  @ViewChild('statsBars') statsBarsRef!: ElementRef<HTMLDivElement>;
  @ViewChild('activityList') activityListRef!: ElementRef<HTMLDivElement>;

  // ══════════════════════════════════════════════════════════════
  // Component State
  // ══════════════════════════════════════════════════════════════

  // ── Todos data ──
  todos: Todo[] = [];
  todosLoading = false;
  todosError = '';

  // ── Subscriptions — stored so we can unsubscribe in ngOnDestroy ──
  // Not cancelling subscriptions = they run on a dead component = memory leak.
  private todoSub?: Subscription;
  private notifSub?: Subscription;

  // ── Timer for "last seen X sec ago" ──
  // setInterval returns a numeric ID. We store it to clearInterval in ngOnDestroy.
  secondsSinceActive = 0;
  private lastSeenTimer: ReturnType<typeof setInterval> | null = null;

  // ── Lifecycle log — displayed in the UI ──
  lifecycleLog: LifecycleEntry[] = [];

  // ── Counters for frequently-firing hooks ──
  doCheckCount = 0;
  contentCheckedCount = 0;
  viewCheckedCount = 0;
  onChangesCount = 0;

  // ── Change Detection controls ──
  isDetached = false;
  checkCount = 0;
  lastCheckedAt: Date = new Date();

  // ── ngDoCheck mutation detection ──
  // We store the previous status to detect mutations Angular would miss.
  private prevStatus: string = '';

  // ── Experiment tracking ──
  lastCaughtBy = 'none';
  lastCaughtByCss = '';

  // ── Scroll control for ngAfterViewChecked ──
  private shouldScrollToBottom = false;

  // ── Latest notification (from subscription) ──
  latestNotif: Notification | null = null;

  // ── Resize handler reference — stored to remove in ngOnDestroy ──
  // We use an arrow function property so 'this' is bound correctly.
  private onResize = (): void => {
    console.log('[resize] window resized, detail component aware');
  };

  // ══════════════════════════════════════════════════════════════
  // CONSTRUCTOR
  // ══════════════════════════════════════════════════════════════
  //
  // Angular calls this first to create the object and resolve DI.
  // @Input() developer is NOT set here — it is undefined.
  // Only inject services here. Never read inputs, never call HTTP.
  //
  // Why? Because Angular creates the component class first, THEN
  // sets @Input properties from the parent template. The constructor
  // runs before that binding step.
  //
  // ChangeDetectorRef is injected to control CD programmatically.
  // We need it for detach/reattach/markForCheck/detectChanges.
  // ══════════════════════════════════════════════════════════════
  constructor(
    private devService: DeveloperService,
    private notifService: NotificationService,
    private cdr: ChangeDetectorRef
  ) {
    // developer is undefined here — prove it in the console.
    console.log('[constructor] developer =', this.developer);

    this.addLog('constructor', 'developer = undefined', 'hook-constructor');
  }

  // ══════════════════════════════════════════════════════════════
  // ngOnChanges(changes: SimpleChanges)
  // ══════════════════════════════════════════════════════════════
  //
  // Fires BEFORE ngOnInit (first time) and every time parent passes
  // a new @Input reference. The SimpleChanges object contains:
  //   changes['developer'].firstChange    → true on very first run
  //   changes['developer'].previousValue  → who was selected before
  //   changes['developer'].currentValue   → who is selected now
  //
  // Use it to: re-fetch todos when a different developer is selected.
  //
  // This hook ONLY fires on REFERENCE changes (new object via spread).
  // If the parent MUTATES a property on the same reference (dev.status = 'busy'),
  // ngOnChanges does NOT fire — that's what ngDoCheck is for.
  // ══════════════════════════════════════════════════════════════
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['developer']) {
      const change = changes['developer'];
      const prev = change.previousValue?.name || '?';
      const curr = change.currentValue?.name || '?';

      this.onChangesCount++;

      if (change.firstChange) {
        // First time: ngOnChanges runs before ngOnInit.
        // @Input is now set for the first time.
        console.log(`[ngOnChanges FIRST] current = ${curr}  |  firstChange = true`);
        this.addLog('ngOnChanges', `${curr} (first)`, 'hook-onchanges');
      } else {
        // Subsequent change: user selected a different developer.
        // Re-fetch todos for the new developer.
        console.log(`[ngOnChanges] ${prev} → ${curr}  |  firstChange = false`);
        this.addLog('ngOnChanges', `${prev} → ${curr}`, 'hook-onchanges');
        this.fetchTodos();

        // Track for the experiment panel
        this.lastCaughtBy = 'ngOnChanges';
        this.lastCaughtByCss = 'hook-onchanges';
      }

      // Update prevStatus for ngDoCheck mutation detection.
      this.prevStatus = this.developer?.status || '';
    }
  }

  // ══════════════════════════════════════════════════════════════
  // ngOnInit
  // ══════════════════════════════════════════════════════════════
  //
  // Fires ONCE. All @Input() values are available now.
  // Best place for: initial HTTP call, starting intervals, subscriptions.
  //
  // Why here and not constructor?
  //   Constructor: @Input() is undefined — can't use developer.id.
  //   ngOnInit: @Input() is set — safe to use developer.id for HTTP.
  //
  // What breaks if you put HTTP in constructor?
  //   developer.id would be undefined → wrong API call or crash.
  // ══════════════════════════════════════════════════════════════
  ngOnInit(): void {
    console.log('[ngOnInit] developer ready =', this.developer?.name);
    this.addLog('ngOnInit', `${this.developer?.name} ready`, 'hook-oninit');

    // ── Initial HTTP call for this developer's todos ──
    // developer.id comes from @Input — available only from ngOnInit onward.
    this.fetchTodos();

    // ── Start the "last seen X sec ago" counter ──
    // setInterval is a native browser timer — Angular does not manage it.
    // Store the return value so we can clearInterval in ngOnDestroy.
    // Forgetting clearInterval = timer runs forever after component is destroyed = memory leak.
    this.lastSeenTimer = setInterval(() => {
      this.secondsSinceActive++;
      // For OnPush: the timer runs outside Angular's awareness.
      // We must manually tell Angular to check this component.
      // Without this, the counter would update internally but the view would NOT refresh.
      this.cdr.markForCheck();
    }, 1000);

    // ── Subscribe to latest notifications ──
    // Store the Subscription to cancel it in ngOnDestroy.
    // Not cancelling = subscription runs on a dead component = memory leak.
    this.notifSub = this.notifService.latestNotification$
      .subscribe(n => {
        this.latestNotif = n;
        // Signal Angular to re-check this OnPush component on next CD cycle.
        this.cdr.markForCheck();
      });
  }

  // ══════════════════════════════════════════════════════════════
  // ngDoCheck
  // ══════════════════════════════════════════════════════════════
  //
  // Fires on EVERY change detection cycle — very frequently.
  //
  // Angular's default CD detects REFERENCE changes, not MUTATIONS.
  // If parent mutates developer.status directly (without creating
  // a new object), ngOnChanges does NOT fire.
  // ngDoCheck runs on every cycle, so we can manually compare
  // the current value to the previous value and catch mutations.
  //
  // KEEP LIGHTWEIGHT — only primitive comparisons here.
  // Heavy logic in ngDoCheck = performance disaster (it runs constantly).
  //
  // What breaks if you remove ngDoCheck?
  //   Mutations (dev.status = 'busy') would go undetected.
  //   The view would show stale data until the next reference change.
  // ══════════════════════════════════════════════════════════════
  ngDoCheck(): void {
    this.doCheckCount++;
    this.checkCount++;
    this.lastCheckedAt = new Date();

    // ── Mutation detection: compare current status to stored previous ──
    if (this.developer && this.developer.status !== this.prevStatus) {
      console.log('[ngDoCheck] mutation caught:', this.prevStatus, '→', this.developer.status);
      this.addLog('ngDoCheck', `mutation: ${this.prevStatus} → ${this.developer.status}`, 'hook-docheck');
      this.prevStatus = this.developer.status;

      // Track for experiment panel
      this.lastCaughtBy = 'ngDoCheck';
      this.lastCaughtByCss = 'hook-docheck';
    }
  }

  // ══════════════════════════════════════════════════════════════
  // ngAfterContentInit
  // ══════════════════════════════════════════════════════════════
  //
  // Fires ONCE after <ng-content> projected content is fully initialized.
  // @ContentChild queries are available here (not before).
  //
  // In this component, the parent could project extra info into this
  // component (though our current usage doesn't). The hook still fires
  // to confirm projected content is ready.
  //
  // What breaks if you read @ContentChild in constructor or ngOnInit?
  //   It would be undefined — projected content isn't initialized yet.
  // ══════════════════════════════════════════════════════════════
  ngAfterContentInit(): void {
    console.log('[ngAfterContentInit] projected content ready');
    this.addLog('ngAfterContentInit', 'content ready', 'hook-aci');
  }

  // ══════════════════════════════════════════════════════════════
  // ngAfterContentChecked
  // ══════════════════════════════════════════════════════════════
  //
  // Fires after every CD cycle's content check. Runs constantly.
  // Useful for reacting to projected content changes.
  // We just increment a counter to show how often it fires.
  // ══════════════════════════════════════════════════════════════
  ngAfterContentChecked(): void {
    this.contentCheckedCount++;
  }

  // ══════════════════════════════════════════════════════════════
  // ngAfterViewInit
  // ══════════════════════════════════════════════════════════════
  //
  // Fires ONCE after this component's OWN template is fully rendered.
  // @ViewChild is available HERE — it is undefined in ngOnInit.
  //
  // Use for: DOM manipulation, chart init, auto-focus, addEventListener.
  //
  // We access the #statsBars element to fade it in (opacity 0 → 1).
  // We add a native resize listener (must remove in ngOnDestroy).
  //
  // What breaks if you read @ViewChild in ngOnInit?
  //   statsBarsRef would be undefined → crash on .nativeElement access.
  // ══════════════════════════════════════════════════════════════
  ngAfterViewInit(): void {
    console.log('[ngAfterViewInit] DOM ready — @ViewChild available');
    this.addLog('ngAfterViewInit', 'DOM ready', 'hook-avi');

    // Access the #statsBars element — only exists in DOM from this point.
    // Set opacity to 1 to trigger the CSS transition (starts at 0).
    if (this.statsBarsRef) {
      this.statsBarsRef.nativeElement.style.opacity = '1';
    }

    // Native addEventListener — must removeEventListener in ngOnDestroy.
    // Angular's @HostListener is auto-managed, but native listeners are NOT.
    // Forgetting to remove = listener fires on a destroyed component = memory leak.
    window.addEventListener('resize', this.onResize);
  }

  // ══════════════════════════════════════════════════════════════
  // ngAfterViewChecked
  // ══════════════════════════════════════════════════════════════
  //
  // Fires after every view check. Runs constantly like ngDoCheck.
  // Use for: reacting to DOM changes after Angular has updated the view.
  //
  // We use it to scroll the activity list to bottom when new todos arrive.
  // This can't be done in the HTTP callback because Angular hasn't
  // rendered the new items yet at that point.
  // ══════════════════════════════════════════════════════════════
  ngAfterViewChecked(): void {
    this.viewCheckedCount++;

    // Scroll activity list to bottom when new todos arrive.
    // shouldScrollToBottom is set in fetchTodos after HTTP response.
    // We do the scroll HERE because the DOM is now updated with new items.
    if (this.shouldScrollToBottom && this.activityListRef) {
      this.activityListRef.nativeElement.scrollTop =
        this.activityListRef.nativeElement.scrollHeight;
      this.shouldScrollToBottom = false;
    }
  }

  // ══════════════════════════════════════════════════════════════
  // ngOnDestroy
  // ══════════════════════════════════════════════════════════════
  //
  // Fires ONCE just before Angular removes this component from the DOM.
  // CANCEL everything started in ngOnInit — or you get memory leaks.
  //
  // What to clean up:
  //   1. clearInterval — stop the "X sec ago" timer
  //   2. .unsubscribe() — stop RxJS subscriptions
  //   3. removeEventListener — stop native DOM listeners
  //
  // What breaks if you skip cleanup?
  //   - setInterval keeps firing → incrementing state on a dead component
  //   - Subscription keeps receiving → processing data for nothing
  //   - Event listener keeps firing → accessing destroyed DOM references
  // ══════════════════════════════════════════════════════════════
  ngOnDestroy(): void {
    // Stop the "X sec ago" timer.
    if (this.lastSeenTimer) {
      clearInterval(this.lastSeenTimer);
      console.log('[ngOnDestroy] interval cleared');
    }

    // Stop the todo subscription.
    if (this.todoSub) {
      this.todoSub.unsubscribe();
      console.log('[ngOnDestroy] todoSub unsubscribed');
    }

    // Stop the notification subscription.
    if (this.notifSub) {
      this.notifSub.unsubscribe();
      console.log('[ngOnDestroy] notifSub unsubscribed');
    }

    // Remove the native resize listener.
    window.removeEventListener('resize', this.onResize);
    console.log('[ngOnDestroy] resize listener removed');

    this.addLog('ngOnDestroy', 'all cleaned up', 'hook-ondestroy');
  }

  // ══════════════════════════════════════════════════════════════
  // CHANGE DETECTION CONTROL METHODS
  // ══════════════════════════════════════════════════════════════

  // ── detachCD: removes this component from Angular's CD tree ──
  // Stats freeze. setInterval still runs internally but the VIEW won't update.
  // This simulates an aggressive manual performance optimization.
  detachCD(): void {
    this.cdr.detach();
    this.isDetached = true;
    console.log('[CD] Component detached from change detection tree');
    this.addLog('CD Control', 'DETACHED', 'hook-ondestroy');
    // Need one final detectChanges to show the "Detached" state in UI
    this.cdr.detectChanges();
  }

  // ── reattachCD: adds component back to CD tree ──
  // Normal CD resumes. The view catches up with all missed state changes.
  reattachCD(): void {
    this.cdr.reattach();
    this.isDetached = false;
    console.log('[CD] Component reattached to change detection tree');
    this.addLog('CD Control', 'REATTACHED', 'hook-oninit');
  }

  // ── markForCheck: schedules this OnPush component for the NEXT CD cycle ──
  // Does NOT trigger immediately — waits for the next CD run.
  // Use when data arrives from outside Angular (WebSocket, native callback).
  manualMarkForCheck(): void {
    this.cdr.markForCheck();
    console.log('[CD] markForCheck() called — will check on next cycle');
    this.addLog('CD Control', 'markForCheck() called', 'hook-docheck');
  }

  // ── detectChanges: triggers an IMMEDIATE CD run on this component ──
  // Runs right now, not next cycle. Use when you need the view
  // to update instantly (e.g., after a synchronous state change).
  manualDetectChanges(): void {
    this.cdr.detectChanges();
    console.log('[CD] detectChanges() called — immediate check');
    this.addLog('CD Control', 'detectChanges() called', 'hook-avi');
  }

  // ══════════════════════════════════════════════════════════════
  // EXPERIMENT METHODS: ngOnChanges vs ngDoCheck
  // ══════════════════════════════════════════════════════════════

  // ── replaceObject: creates a NEW reference ──
  // Spread { ...developer, status: 'online' } creates a new object.
  // This triggers ngOnChanges because the @Input reference changed.
  // The parent must handle this by passing the new object back via @Input.
  replaceObject(): void {
    // Emit to parent — parent will set the @Input with the new reference.
    // This simulates: parent does [developer]="newObj" → ngOnChanges fires.
    const updated: Developer = {
      ...this.developer,
      status: this.developer.status === 'online' ? 'busy' : 'online'
    };
    this.replaceRequest.emit(updated);
    console.log('[Experiment] Replace Object — ngOnChanges should fire');
  }

  // ── mutateProperty: changes a property on the SAME reference ──
  // Does NOT create a new object — same reference in memory.
  // ngOnChanges will NOT fire. Only ngDoCheck can catch this.
  mutateProperty(): void {
    // Mutate in place — same reference, different property value.
    const newStatus = this.developer.status === 'online' ? 'busy'
      : this.developer.status === 'busy' ? 'offline'
        : 'online';
    this.developer.status = newStatus;
    console.log('[Experiment] Mutate Property — only ngDoCheck should catch this');
    console.log('[ngOnChanges] NOT fired ← same reference');
    // Force a CD cycle so ngDoCheck runs and catches the mutation.
    this.cdr.markForCheck();
  }

  // ══════════════════════════════════════════════════════════════
  // HELPER METHODS
  // ══════════════════════════════════════════════════════════════

  // ── fetchTodos: loads todos from the API for the current developer ──
  private fetchTodos(): void {
    if (!this.developer) return;

    this.todosLoading = true;
    this.todosError = '';

    // Cancel any in-flight request from a previous developer.
    // This prevents data from the wrong developer appearing briefly.
    this.todoSub?.unsubscribe();

    // getTodos returns Observable<Todo[]> — nothing happens until we subscribe.
    // We store the Subscription to cancel it in ngOnDestroy.
    this.todoSub = this.devService.getTodos(this.developer.id).subscribe({
      next: (todos) => {
        // Take max 3 todos and shorten their text to 2 words
        this.todos = todos.slice(0, 3).map(t => {
          const words = t.title.split(' ');
          t.title = words.slice(0, 2).join(' ');
          return t;
        });
        this.todosLoading = false;
        // Flag for ngAfterViewChecked to scroll to bottom after render.
        this.shouldScrollToBottom = true;
        // Reset the "last active" counter on fresh data load.
        this.secondsSinceActive = 0;
        // Tell Angular to re-render (OnPush needs this for async data).
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.todosError = err.message || 'Failed to load todos';
        this.todosLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  // ── addLog: adds an entry to the lifecycle log panel ──
  private addLog(hook: string, detail: string, cssClass: string): void {
    this.lifecycleLog.push({
      hook,
      detail,
      cssClass,
      timestamp: new Date()
    });
    // Keep only last 20 entries to prevent unbounded growth.
    if (this.lifecycleLog.length > 20) {
      this.lifecycleLog = this.lifecycleLog.slice(-20);
    }
  }

  // ── clearLog: empties the lifecycle log panel ──
  clearLog(): void {
    this.lifecycleLog = [];
  }

  // ── trackBy functions for *ngFor ──
  trackLogEntry(index: number): number {
    return index;
  }

  trackTodoById(index: number, todo: Todo): number {
    return todo.id;
  }
}
