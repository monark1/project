// ─────────────────────────────────────────────────────────────────
// activity-filter.pipe.ts — IMPURE Pipe (pure: false).
//
// What:  Filters a Developer[] array by name, matching against
//        a search query string. Used in developer-list to filter
//        cards as the user types.
//
// Why Impure:  The developers array might be MUTATED (items pushed
//              in) rather than REPLACED with a new reference.
//              A pure pipe only re-runs when the input reference
//              changes — it would NOT detect a .push() mutation.
//              Making this impure forces Angular to re-run the
//              pipe on every CD cycle, which catches mutations.
//
// What breaks if you make this pure?
//              If the parent pushes a new developer into the array
//              (without creating a new array reference), the filter
//              will NOT update — the list becomes stale.
//
// Performance note:  Impure pipes run very frequently. Keep the
//              transform() body lightweight — simple string matching
//              is fine. Never put HTTP calls in an impure pipe.
//
// Angular concept: @Pipe with pure: false, PipeTransform,
//                  demonstrating the pure/impure trade-off.
// ─────────────────────────────────────────────────────────────────

import { Pipe, PipeTransform } from '@angular/core';
import { Developer } from '../models/models';

// standalone: true — imported directly into components, no NgModule.
// pure: false — re-runs on EVERY change detection cycle.
@Pipe({
  name: 'activityFilter',
  standalone: true,
  pure: false
})
export class ActivityFilterPipe implements PipeTransform {

  /**
   * transform() filters the developer list by name.
   * Called by Angular automatically when used in a template:
   *   *ngFor="let dev of developers | activityFilter:searchQuery"
   *
   * @param developers — the full array of Developer objects
   * @param query — the search string from [(ngModel)] input
   * @returns — filtered array matching the query
   */
  transform(developers: Developer[] | null, query: string): Developer[] {
    // Guard: if no developers yet (async hasn't resolved), return empty array.
    // This prevents "cannot read property 'filter' of null" errors.
    if (!developers) {
      return [];
    }

    // Guard: if query is empty or whitespace-only, return all developers.
    // trim() prevents filtering on accidental spaces.
    if (!query || !query.trim()) {
      return developers;
    }

    // Case-insensitive search: convert both sides to lowercase.
    // .includes() checks if the query is a substring of the developer's name.
    const lowerQuery = query.toLowerCase();
    return developers.filter(dev =>
      dev.name.toLowerCase().includes(lowerQuery)
    );
  }
}
