// ─────────────────────────────────────────────────────────────────
// time-ago.pipe.ts — PURE Pipe (default).
//
// What:  Transforms a Date/string/number into a human-readable
//        relative time string like "just now", "3 min ago", "2 hr ago".
//
// Why Pure:  Pure pipes only re-run when the INPUT VALUE changes
//            (by reference for objects, by value for primitives).
//            A timestamp doesn't change once set, so re-computing
//            every CD cycle would waste CPU for zero benefit.
//            Angular caches the last result and skips the transform
//            call if the input hasn't changed.
//
// What breaks if you make this impure?
//            Nothing breaks functionally — but it runs on EVERY
//            change detection cycle (potentially 60+ times/sec),
//            which is wasteful since the output won't change until
//            a new notification arrives.
//
// Angular concept: @Pipe decorator, PipeTransform interface,
//                  pure vs impure distinction.
// ─────────────────────────────────────────────────────────────────

import { Pipe, PipeTransform } from '@angular/core';

// standalone: true — no NgModule needed, imported directly into components.
// pure is true by default — we state it explicitly for learning clarity.
@Pipe({
  name: 'timeAgo',
  standalone: true,
  pure: true
})
export class TimeAgoPipe implements PipeTransform {

  /**
   * transform() is the only required method from PipeTransform.
   * Angular calls it with the value left of the pipe operator.
   * Example in template:  {{ notif.timestamp | timeAgo }}
   *
   * @param value — the Date, ISO string, or epoch ms to convert
   * @returns — human-readable string like "3 min ago"
   */
  transform(value: Date | string | number): string {
    // Guard: if value is null/undefined, return empty string.
    // This avoids errors when async data hasn't loaded yet.
    if (!value) {
      return '';
    }

    // Convert any input format to a Date object for consistent math.
    const date = new Date(value);
    const now = Date.now();

    // Difference in seconds between now and the timestamp.
    const diffSeconds = Math.floor((now - date.getTime()) / 1000);

    // Return the most appropriate human-readable label.
    // Check from smallest to largest time unit.
    if (diffSeconds < 5) {
      return 'just now';
    }
    if (diffSeconds < 60) {
      return `${diffSeconds}s ago`;
    }

    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) {
      return `${diffMinutes} min ago`;
    }

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) {
      return `${diffHours} hr ago`;
    }

    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  }
}
