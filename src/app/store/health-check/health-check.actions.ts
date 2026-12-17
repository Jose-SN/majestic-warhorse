import { createActionGroup, props } from '@ngrx/store';

export const HealthCheckActions = createActionGroup({
  source: 'Health Check',
  events: {
    // `reachable` interprets every outcome (incl. HTTP errors) as a boolean, so
    // there is no failure action — the check always resolves to a Result.
    'Check Reachability': props<{ url: string }>(),
    'Check Reachability Result': props<{ url: string; reachable: boolean }>(),
  },
});
