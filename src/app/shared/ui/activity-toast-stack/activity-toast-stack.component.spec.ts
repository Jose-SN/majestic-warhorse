import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  ACTIVITY_TOAST_PRESENTATION,
  ActivityPresentation,
  ActivityService,
} from 'src/app/core/activity/activity.service';
import { ActivityToastStackComponent } from './activity-toast-stack.component';

describe('ActivityToastStackComponent', () => {
  function create(presentation: ActivityPresentation) {
    TestBed.configureTestingModule({
      imports: [ActivityToastStackComponent],
      providers: [{ provide: ACTIVITY_TOAST_PRESENTATION, useValue: presentation }],
    });
    const fixture: ComponentFixture<ActivityToastStackComponent> =
      TestBed.createComponent(ActivityToastStackComponent);
    const activity = TestBed.inject(ActivityService);
    const render = async () => {
      await fixture.whenStable();
      fixture.detectChanges();
    };
    return { fixture, activity, el: fixture.nativeElement as HTMLElement, render };
  }

  it('renders each severity with its icon and an alert role for errors', async () => {
    const { activity, el, render } = create('stack');
    activity.success('Saved', 'Changes are live.');
    activity.error('Could not save', 'Name is required.');
    activity.warn('Slow connection');
    await render();

    const success = el.querySelector('[data-testid="activity-toast-success"]')!;
    const error = el.querySelector('[data-testid="activity-toast-error"]')!;
    const warn = el.querySelector('[data-testid="activity-toast-warn"]')!;
    expect(success.textContent).toContain('Changes are live.');
    expect(success.getAttribute('role')).toBe('status');
    expect(error.getAttribute('role')).toBe('alert');
    expect(error.querySelector('.ds-toast-icon')?.textContent).toContain('error');
    expect(warn.querySelectorAll('p')).toHaveLength(1);
    expect(el.querySelector('[role="region"]')?.getAttribute('aria-label')).toBe('Activity notifications');
  });

  it('dismisses a toast from its close button', async () => {
    const { activity, el, render } = create('stack');
    activity.success('Saved');
    await render();

    el.querySelector<HTMLButtonElement>('button[aria-label="Dismiss notification"]')!.click();
    await render();
    expect(el.querySelector('[data-testid="activity-toast-success"]')).toBeNull();
  });

  it('banner: one toast, no region or per-toast role', async () => {
    const { activity, el, render } = create('banner');
    activity.success('One');
    activity.success('Two');
    await render();

    expect(el.querySelectorAll('[data-testid="activity-toast-success"]')).toHaveLength(1);
    expect(el.querySelector('[role="region"]')).toBeNull();
    expect(el.querySelector('[role]')).toBeNull();
  });
});
