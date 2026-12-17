import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { IManagedLiveClass } from '@web-app/services/api-service/live-classes-api.service';
import { LiveClassCardComponent } from './live-class-card.component';

describe('LiveClassCardComponent', () => {
  function render(over: Partial<IManagedLiveClass> = {}, inputs: Record<string, unknown> = {}): HTMLElement {
    TestBed.configureTestingModule({ imports: [LiveClassCardComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(LiveClassCardComponent);
    fixture.componentRef.setInput('liveClass', {
      id: 'a', courseId: 'c', title: 'Fractions', scheduledStart: '2026-12-10T10:00:00Z', status: 'scheduled', provider: 'demo', ...over,
    });
    for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value);
    fixture.detectChanges();
    return fixture.nativeElement;
  }
  const text = (el: HTMLElement) => el.textContent ?? '';

  it('offers Join for a scheduled class but not an ended one', () => {
    expect(text(render())).toContain('Join');
    TestBed.resetTestingModule();
    expect(text(render({ status: 'ended' }))).not.toContain('Join');
  });

  it('shows management actions to managers only', () => {
    expect(text(render())).not.toContain('Attendance');
    TestBed.resetTestingModule();
    const manager = text(render({}, { isManager: true }));
    for (const label of ['Start', 'Cancel class', 'Attendance']) expect(manager).toContain(label);
  });

  it('gives the featured card calendar and copy-link buttons that emit', () => {
    TestBed.configureTestingModule({ imports: [LiveClassCardComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(LiveClassCardComponent);
    fixture.componentRef.setInput('liveClass', {
      id: 'a', courseId: 'c', title: 'Fractions', scheduledStart: '2026-12-10T10:00:00Z', status: 'scheduled', provider: 'demo',
    });
    fixture.componentRef.setInput('featured', 'next');
    fixture.detectChanges();
    const emitted: string[] = [];
    fixture.componentInstance.calendar.subscribe(() => emitted.push('calendar'));
    fixture.componentInstance.copyLink.subscribe(() => emitted.push('copy'));
    const el: HTMLElement = fixture.nativeElement;
    el.querySelector<HTMLButtonElement>('[aria-label="Add Fractions to calendar"]')!.click();
    el.querySelector<HTMLButtonElement>('[aria-label="Copy link to Fractions"]')!.click();
    expect(emitted).toEqual(['calendar', 'copy']);

    fixture.componentRef.setInput('linkCopied', true);
    fixture.detectChanges();
    expect(el.querySelector('[aria-label="Link copied for Fractions"]')).not.toBeNull();
  });

  it('leaves the buttons off compact cards and finished classes', () => {
    expect(render().querySelector('[aria-label="Add Fractions to calendar"]')).toBeNull();
    TestBed.resetTestingModule();
    expect(render({ status: 'ended' }, { featured: 'next' }).querySelector('[aria-label="Add Fractions to calendar"]')).toBeNull();
  });

  it('writes "LIVE NOW" as text and omits an unknown host', () => {
    const live = text(render({ status: 'live' }, { featured: 'live' }));
    expect(live).toContain('LIVE NOW');
    expect(live).not.toContain('Hosted by');
  });
});
