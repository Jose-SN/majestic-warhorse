import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { LearningCalendarComponent } from './learning-calendar.component';
import { ILiveClass } from '@shared-services/api-service/live-classes-api.service';
import { CommonService } from '@web-app/shared/services/common.service';
import { LiveClassesFacade } from '@shared-services/store/live-classes/live-classes.facade';

describe('LearningCalendarComponent', () => {
  const at = (dayOffset: number, hour: number): string => {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    d.setHours(hour, 0, 0, 0);
    return d.toISOString();
  };
  const liveClass = (
    id: string,
    title: string,
    start: string,
    status: ILiveClass['status'] = 'scheduled'
  ): ILiveClass => ({
    id,
    courseId: 'c1',
    title,
    scheduledStart: start,
    status,
    provider: 'livekit',
    courseTitle: 'Transformers',
  });

  function create(classes: ILiveClass[]) {
    const facade = { loadUpcoming: vi.fn().mockReturnValue(of(classes)), join: vi.fn() };
    TestBed.configureTestingModule({
      imports: [LearningCalendarComponent],
      providers: [
        { provide: LiveClassesFacade, useValue: facade },
        {
          provide: CommonService,
          useValue: { loginedUserInfo: { id: 'u1' }, openToaster: () => {} },
        },
        { provide: Router, useValue: { navigate: () => Promise.resolve(true) } },
      ],
    });
    const fixture = TestBed.createComponent(LearningCalendarComponent);
    fixture.detectChanges();
    return { fixture, facade, el: fixture.nativeElement as HTMLElement };
  }

  it('loads the learner’s classes and shows the current month', () => {
    const { el, facade } = create([]);
    expect(facade.loadUpcoming).toHaveBeenCalledWith('u1');
    const month = new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    expect(el.querySelector('[data-testid="calendar-title"]')?.textContent).toContain(month);
  });

  it('puts a class on its day and lists it for the selected day', () => {
    const { el } = create([liveClass('a', 'Attention heads', at(0, 10))]);
    expect(el.querySelectorAll('[data-testid="class-pill"]').length).toBe(1);
    expect(el.querySelector('[data-testid="selected-label"]')?.textContent).toContain('today');
    expect(el.querySelector('[data-testid="selected-item"]')?.textContent).toContain(
      'Attention heads'
    );
  });

  it('shows another day’s classes after selecting it', () => {
    const { fixture, el } = create([liveClass('a', 'Later class', at(1, 9))]);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    fixture.componentInstance.selectDay(
      new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate())
    );
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="selected-item"]')?.textContent).toContain('Later class');
  });

  it('says so when the selected day is empty', () => {
    const { el } = create([liveClass('a', 'Elsewhere', at(2, 9))]);
    expect(el.querySelector('[data-testid="selected-empty"]')).not.toBeNull();
  });

  it('offers the live class as up next, ahead of an earlier scheduled one', () => {
    const { el } = create([
      liveClass('a', 'Scheduled', at(0, 8)),
      liveClass('b', 'Happening now', at(0, 7), 'live'),
    ]);
    expect(el.querySelector('[data-testid="up-next-title"]')?.textContent).toContain(
      'Happening now'
    );
    expect(el.querySelector('[data-testid="up-next-label"]')?.textContent).toContain('Live now');
  });

  it('joins from the up next card', () => {
    const { el, facade } = create([liveClass('a', 'Class', at(0, 23))]);
    facade.join.mockReturnValue(
      of({ id: 'a', grant: { mode: 'link', joinUrl: '' }, joinUrl: null })
    );
    el.querySelector<HTMLButtonElement>('[data-testid="join-next"]')!.click();
    expect(facade.join).toHaveBeenCalledWith('a');
  });

  it('filters by search text', () => {
    const { fixture, el } = create([
      liveClass('a', 'Attention heads', at(0, 10)),
      liveClass('b', 'Dataframes', at(0, 12)),
    ]);
    fixture.componentInstance.onSearch('dataframe');
    fixture.detectChanges();
    const pills = Array.from(el.querySelectorAll('[data-testid="class-pill"]')).map(
      (p) => p.textContent
    );
    expect(pills.length).toBe(1);
    expect(pills[0]).toContain('Dataframes');
  });

  it('steps a month and returns to today', () => {
    const { fixture, el } = create([]);
    const before = el.querySelector('[data-testid="calendar-title"]')!.textContent;
    fixture.componentInstance.step(1);
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="calendar-title"]')!.textContent).not.toBe(before);
    el.querySelector<HTMLButtonElement>('[data-testid="go-today"]')!.click();
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="calendar-title"]')!.textContent).toBe(before);
  });

  it('shows one week in the week view', () => {
    const { fixture, el } = create([]);
    fixture.componentInstance.setView('week');
    fixture.detectChanges();
    expect(el.querySelectorAll('[data-testid="day-cell"]').length).toBe(7);
  });

  it('lists the month’s classes by day in the agenda view', () => {
    const { fixture, el } = create([liveClass('a', 'Today class', at(0, 10))]);
    fixture.componentInstance.setView('agenda');
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="agenda"]')?.textContent).toContain('Today class');
  });
});
