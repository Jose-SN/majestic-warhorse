import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { LiveClassesFacade } from 'src/app/store/live-classes/live-classes.facade';
import { CommonService } from 'src/app/shared/services/common.service';
import { LiveClassesComponent } from './live-classes.component';

describe('LiveClassesComponent', () => {
  const inHours = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();
  const cls = (id: string, title: string, over: object = {}) => ({
    id, courseId: 'c', title, scheduledStart: inHours(2), status: 'scheduled', provider: 'demo', ...over,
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
          useValue: { loadUpcoming: () => classes$, loadReplays: () => replays$, loadResources: () => of([]) },
        },
        {
          provide: CommonService,
          useValue: {
            adminRoleType: ['teacher'],
            loginedUserInfo: { id: 'u1', role: 'student' },
            allUsersList: [],
            getCommonSearchText: () => search,
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(LiveClassesComponent);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('features a live class', () => {
    const { el } = render(of([cls('a', 'Fractions', { status: 'live' })]));
    expect(el.querySelector('[data-testid="featured"]')?.textContent).toContain('Live now');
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
    for (const text of ['Streaming now', 'Replay library', 'Upcoming and replay sessions', 'Pre-class prep', 'Sunday School', 'Ask AI guide']) expect(el.textContent).toContain(text);
    expect(el.querySelector('app-week-calendar')).not.toBeNull();
  });

  it('hides replays when they fail but still shows classes', () => {
    const { el } = render(of([cls('a', 'Fractions')]), throwError(() => new Error('x')));
    expect(el.textContent).toContain('Fractions');
    expect(el.textContent).not.toContain('Watch replay');
    expect(el.textContent).not.toContain('Try again');
  });

  it('keeps "Try again" when the class list fails', () => {
    expect(render(throwError(() => new Error('boom'))).el.textContent).toContain('Try again');
  });

  it('filters by search text and category', () => {
    const { fixture, el } = render(
      of([
        cls('a', 'Fractions', { status: 'live', courseCategory: 'Maths' }),
        cls('b', 'Painting', { courseCategory: 'Art' }),
        cls('c', 'Algebra', { courseCategory: 'Maths' }),
      ])
    );
    const cards = () => ['featured', 'cards'].map((id) => el.querySelector('[data-testid="' + id + '"]')?.textContent ?? '').join(' ');
    search.next('paint');
    fixture.detectChanges();
    expect(cards()).toContain('Painting');
    expect(cards()).not.toContain('Algebra');
    search.next('');
    Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim().endsWith('Maths'))!.click();
    fixture.detectChanges();
    expect(cards()).toContain('Algebra');
    expect(cards()).not.toContain('Painting');
  });
});
