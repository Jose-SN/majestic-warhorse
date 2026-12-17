/**
 * Lets pending promise callbacks run. The app is zoneless, so
 * `fixture.whenStable()` does not wait for promises that a component started on
 * its own (for example a facade `load...()` call). Call this, then
 * `fixture.detectChanges()`.
 */
export const flushPromises = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));
