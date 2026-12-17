import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { LogoutService } from 'src/app/core/auth/logout.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { CourseDetailsService } from '../course-details/course-details.service';
import { CoursesComponent } from './courses.component';
import { CoursesService } from './courses.service';
import { ICourseList } from './modal/course-list';

describe('CoursesComponent', () => {
  const course = (id: string, title: string, over: Partial<ICourseList> = {}): ICourseList =>
    ({
      id,
      courseTitle: title,
      courseCoverImage: '',
      courseDescription: '',
      chapters: [],
      createdBy: { id: 't', first_name: 'Ada', last_name: 'Lovelace' },
      creation_date: new Date('2026-12-01'),
      modification_date: new Date('2026-12-01'),
      chapterDetails: [],
      chapterCompletedCount: 0,
      ...over,
    }) as ICourseList;

  async function render(courses: ICourseList[], role = 'student') {
    TestBed.configureTestingModule({
      imports: [CoursesComponent],
      providers: [
        provideRouter([]),
        { provide: CoursesService, useValue: { getCourseList: () => of(courses) } },
        {
          provide: CourseDetailsService,
          useValue: {
            getCourseStatusList: () => Promise.resolve(),
            getOrganizationStatusQuery: () => ({}),
          },
        },
        {
          provide: CommonService,
          useValue: {
            loginedUserInfo: { id: 'u1', role },
            decodeUrl: (value: string) => value,
            getCommonSearchText: () => new BehaviorSubject(''),
          },
        },
        { provide: LogoutService, useValue: {} },
      ],
    });
    const fixture = TestBed.createComponent(CoursesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  const titles = (el: HTMLElement) =>
    Array.from(el.querySelectorAll('[data-testid="course-card"] h3')).map((h) =>
      h.textContent?.trim()
    );

  it('shows a card per course with progress and author', async () => {
    const { el } = await render([
      course('a', 'Fractions', { completionPercent: '40%', courseStatusLevel: 'Progress' }),
      course('b', 'Painting'),
    ]);
    expect(titles(el)).toEqual(['Fractions', 'Painting']);
    const first = el.querySelector('[data-testid="course-card"]')!;
    expect(first.textContent).toContain('Course by Ada Lovelace');
    expect(first.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('40');
  });

  it('filters by status pill', async () => {
    const { fixture, el } = await render([
      course('a', 'Fractions', { courseStatusLevel: 'Completed' }),
      course('b', 'Painting', { courseStatusLevel: 'New' }),
    ]);
    const pill = Array.from(el.querySelectorAll<HTMLButtonElement>('.ds-pill')).find(
      (b) => b.textContent?.trim() === 'Completed'
    )!;
    pill.click();
    fixture.detectChanges();
    expect(pill.getAttribute('aria-pressed')).toBe('true');
    expect(titles(el)).toEqual(['Fractions']);
  });

  it('opens the course page from the title', async () => {
    const { el } = await render([course('a', 'Fractions')]);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    el.querySelector<HTMLButtonElement>('[data-testid="course-card"] h3 button')!.click();
    expect(vi.mocked(navigate).mock.lastCall![0]).toEqual(['/course-details/a']);
  });

  it('shows the empty state when there are no courses', async () => {
    const { el } = await render([]);
    expect(el.textContent).toContain('No courses available');
  });

  it('gives authors upload, status filter and edit controls', async () => {
    const student = (await render([course('a', 'Fractions')])).el;
    expect(student.textContent).not.toContain('Upload course');
    expect(student.querySelector('[aria-label="Edit Fractions"]')).toBeNull();
    TestBed.resetTestingModule();
    const author = (await render([course('a', 'Fractions')], 'teacher')).el;
    expect(author.textContent).toContain('Upload course');
    expect(author.querySelector('[aria-label="Filter by status"]')).not.toBeNull();
    expect(author.querySelector('[aria-label="Edit Fractions"]')).not.toBeNull();
  });
});
