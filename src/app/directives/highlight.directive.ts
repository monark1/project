// ─────────────────────────────────────────────────────────────────
// highlight.directive.ts — Custom Attribute Directive.
//
// What:  Adds a glowing box-shadow effect on hover to any element
//        it's applied to. The glow colour is configurable via @Input.
//
// How:   Attribute directives attach behaviour to EXISTING elements.
//        They don't create new DOM elements (unlike structural
//        directives like *ngIf or *ngFor).
//        Usage in template:  <div [appHighlight]="'#a78bfa'">
//        or simply:          <div appHighlight>  (uses default colour)
//
// Angular concepts:
//   @Directive  — declares this class as a directive
//   @Input      — receives the highlight colour from parent template
//   @HostBinding — binds a class property to a DOM property on the
//                  host element (the element this directive sits on)
//   @HostListener — listens to DOM events on the host element
//                   (Angular's equivalent of addEventListener)
//
// What breaks if you remove @HostBinding?
//   You'd have to inject ElementRef and manually set styles via
//   nativeElement.style — less declarative, more imperative code.
//
// What breaks if you remove @HostListener?
//   No hover effect — the directive would do nothing visible.
// ─────────────────────────────────────────────────────────────────

import { Directive, HostBinding, HostListener, Input } from '@angular/core';

// standalone: true — imported directly into components.
// selector: '[appHighlight]' — matches any element with this attribute.
// The square brackets in the selector mean "attribute selector" in CSS/Angular.
@Directive({
  selector: '[appHighlight]',
  standalone: true
})
export class HighlightDirective {

  // @Input lets the parent pass a custom hover colour.
  // The input name matches the directive selector for shorthand binding:
  //   [appHighlight]="'#7c3aed'"  sets this.color = '#7c3aed'
  // If no value is provided, defaults to a neutral gray.
  @Input('appHighlight') color: string = '';

  // @HostBinding('style.boxShadow') binds this property to the host
  // element's inline style.boxShadow. Whenever this.shadow changes,
  // Angular automatically updates the DOM — no manual DOM manipulation.
  @HostBinding('style.boxShadow') shadow = 'none';

  // @HostBinding for smooth transition — always applied, not just on hover.
  @HostBinding('style.transition') transition = 'box-shadow 200ms ease';

  // @HostListener('mouseenter') — Angular calls this method when
  // the mouse enters the host element. Equivalent to:
  //   element.addEventListener('mouseenter', () => { ... })
  // but Angular manages the listener lifecycle automatically —
  // no need to removeEventListener in ngOnDestroy.
  @HostListener('mouseenter') onEnter(): void {
    const highlightColor = this.color || '#999';
    // Simple 2px outline on hover — nothing fancy.
    this.shadow = `0 0 0 2px ${highlightColor}`;
  }

  // @HostListener('mouseleave') — fires when mouse leaves the host element.
  // Resets the shadow back to default.
  @HostListener('mouseleave') onLeave(): void {
    this.shadow = 'none';
  }
}
