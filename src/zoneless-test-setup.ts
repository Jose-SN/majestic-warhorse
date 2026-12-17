/**
 * Global test setup (Vitest `setupFiles`): match production (`main.ts`) which uses zoneless change
 * detection with no `zone.js` polyfill. Patches TestBed so every spec gets the
 * same CD strategy as the running app.
 */
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';

const configureTestingModule = TestBed.configureTestingModule.bind(TestBed);

TestBed.configureTestingModule = (moduleDef) =>
  configureTestingModule({
    ...moduleDef,
    providers: [provideZonelessChangeDetection(), ...(moduleDef.providers ?? [])],
  });

/*
 * jsdom (the Vitest DOM) does not implement a few browser APIs the app calls.
 * Minimal stand-ins so components can run; a spec that cares overrides them.
 */
if (!window.matchMedia) {
  window.matchMedia = (query: string): MediaQueryList =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

if (!navigator.clipboard) {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: () => Promise.resolve(), readText: () => Promise.resolve('') },
  });
}

/* Jasmine removed spies after every spec; Vitest keeps them, so restore here. */
afterEach(() => {
  vi.restoreAllMocks();
});
