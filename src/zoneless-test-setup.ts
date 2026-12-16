/**
 * Karma test bootstrap: match production (`main.ts`) which uses zoneless change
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