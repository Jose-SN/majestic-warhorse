import { TestBed } from '@angular/core/testing';
import { WeekCalendarComponent } from './week-calendar.component';

describe('WeekCalendarComponent', () => {
  it('shows seven labelled days and lists the selected day', () => {
    const now = new Date(2026, 11, 10, 9, 0).getTime();
    const fixture = TestBed.createComponent(WeekCalendarComponent);
    fixture.componentRef.setInput('now', now);
    fixture.componentRef.setInput('classes', [
      { id: 'a', courseId: 'c', title: 'Today class', scheduledStart: new Date(now).toISOString(), status: 'scheduled', provider: 'demo' },
      { id: 'b', courseId: 'c', title: 'Friday class', scheduledStart: new Date(2026, 11, 11, 9).toISOString(), status: 'scheduled', provider: 'demo' },
    ]);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const days = el.querySelectorAll<HTMLButtonElement>('button[aria-pressed]');
    expect(days.length).toBe(7);
    expect(days[3].getAttribute('aria-label')).toContain('December 10, 2026');
    expect(el.textContent).toContain('Today class');
    expect(el.textContent).not.toContain('Friday class');
    days[4].click();
    fixture.detectChanges();
    expect(el.textContent).toContain('Friday class');
  });
});
