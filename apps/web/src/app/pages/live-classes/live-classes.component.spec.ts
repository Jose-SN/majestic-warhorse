import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { LiveClassesFacade } from '@shared-services/store/live-classes/live-classes.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { ThemeService } from '@web-app/core/theme/theme.service';
import { LiveClassesComponent } from './live-classes.component';

describe('LiveClassesComponent', () => {
  const inHours = (h: number) => new Date(Date.now() + h * 3600000).toISOString();
  const cls = (id: string, title: string, over: object = {}) => ({
    id,
    courseId: 'c',
    title,
    scheduledStart: inHours(2),
    status: 'scheduled',
    provider: 'demo',
    ...over,
  });
  let search: BehaviorSubject<string>;

  function render(classes$: unknown, replays$: unknown = of([])) {
    search = new BehaviorSubject('');
    TestBed.configureTestingModule({
      imports: [LiveClassesComponent],
      providers: [
        provideRouter([]),
        {
          provide: LiveClassesFacade,
          useValue: {
            loadUpcoming: () => classes$,
            loadReplays: () => replays$,
            loadResources: () => of([]),
          },
        },
        {
          provide: CommonService,
          useValue: {
            adminRoleType: ['teacher'],
            loginedUserInfo: { id: 'u1', role: 'student' },
            allUsersList: [],
            getCommonSearchText: () => search,
            setCommonSearchText: (value: string) => search.next(value),
          },
        },
        { provide: ThemeService, useValue: { setTheme: () => undefined } },
      ],
    });
    const fixture = TestBed.createComponent(LiveClassesComponent);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('features a live class', () => {
    const { el } = render(of([cls('a', 'Fractions', { status: 'live' })]));
    expect(el.querySelector('[data-testid="featured"]')?.textContent).toContain('LIVE NOW');
  });

  it('shows "Next up" when nothing is live', () => {
    const { el } = render(of([cls('a', 'Fractions')]));
    expect(el.querySelector('[data-testid="featured"]')?.textContent).toContain('Next up');
  });

  it('keeps the empty state with no classes or replays', () => {
    expect(render(of([])).el.textContent).toContain('No live classes to show.');
  });

  it('keeps the whole layout when there is nothing to show', () => {
    const { el } = render(of([]));
    for (const text of [
      'Streaming Now',
      'Replay Library',
      'Upcoming & Replay Sessions',
      'Pre-Class Prep',
      'Sunday School',
      'Ask AI Guide',
    ])
      expect(el.textContent).toContain(text);
    expect(el.querySelector('app-week-calendar')).not.toBeNull();
  });

  it('hides replays when they fail but still shows classes', () => {
    const { el } = render(
      of([cls('a', 'Fractions')]),
      throwError(() => new Error('x'))
    );
    expect(el.textContent).toContain('Fractions');
    expect(el.textContent).not.toContain('Watch Replay');
    expect(el.textContent).not.toContain('Try again');
  });

  it('keeps "Try again" when the class list fails', () => {
    expect(render(throwError(() => new Error('boom'))).el.textContent).toContain('Try again');
  });

  it('copies the in-app class page link, never the meeting URL', async () => {
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const { fixture, el } = render(
      of([cls('a', 'Fractions', { status: 'live', joinUrl: 'https://meet.example/secret' })])
    );
    el.querySelector<HTMLButtonElement>('[aria-label="Copy link to Fractions"]')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(write).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenCalledWith(location.origin + '/live-class/a');
    expect(el.querySelector('[aria-label="Link copied for Fractions"]')).not.toBeNull();
  });

  it('saves only the featured class to the calendar', () => {
    const blobs: Blob[] = [];
    vi.spyOn(URL, 'createObjectURL').mockImplementation(
      (b: Blob | MediaSource) => (blobs.push(b as Blob), 'blob:x')
    );
    vi.spyOn(URL, 'revokeObjectURL');
    vi.spyOn(HTMLAnchorElement.prototype, 'click');
    const { el } = render(of([cls('a', 'Fractions', { status: 'live' }), cls('b', 'Painting')]));
    el.querySelector<HTMLButtonElement>('[aria-label="Add Fractions to calendar"]')!.click();
    expect(blobs.length).toBe(1);
    return blobs[0].text().then((ics) => {
      expect(ics).toContain('SUMMARY:Fractions');
      expect(ics).not.toContain('Painting');
    });
  });

  it('filters by search text and category', () => {
    const { fixture, el } = render(
      of([
        cls('a', 'Fractions', { status: 'live', courseCategory: 'Maths' }),
        cls('b', 'Painting', { courseCategory: 'Art' }),
        cls('c', 'Algebra', { courseCategory: 'Maths' }),
      ])
    );
    const cards = () =>
      ['featured', 'cards']
        .map((id) => el.querySelector('[data-testid="' + id + '"]')?.textContent ?? '')
        .join(' ');
    search.next('paint');
    fixture.detectChanges();
    expect(cards()).toContain('Painting');
    expect(cards()).not.toContain('Algebra');
    search.next('');
    Array.from(el.querySelectorAll('button'))
      .find((b) => b.textContent?.trim().endsWith('Maths'))!
      .click();
    fixture.detectChanges();
    expect(cards()).toContain('Algebra');
    expect(cards()).not.toContain('Painting');
  });
});
