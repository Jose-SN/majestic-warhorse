import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { CommonService } from '@web-app/shared/services/common.service';
import { DashboardMobileNavComponent } from './dashboard-mobile-nav.component';

describe('DashboardMobileNavComponent', () => {
  function create(role = 'student', url = '/dashboard') {
    TestBed.configureTestingModule({
      imports: [DashboardMobileNavComponent],
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        { provide: CommonService, useValue: { loginedUserInfo: { role } } },
      ],
    });
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(DashboardMobileNavComponent);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement, navigate, router, url };
  }

  const tab = (el: HTMLElement, label: string) =>
    Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.includes(label))!;

  it('offers Home, Courses, AI mode, Directory and More', () => {
    const { el } = create();
    const labels = Array.from(el.querySelectorAll('button')).map(
      (b) => b.getAttribute('aria-label') || b.querySelector('span:last-child')?.textContent?.trim()
    );
    expect(labels).toEqual(['Home', 'Courses', 'AI Mode', 'Directory', 'More']);
  });

  it('highlights the tab for the current page after navigation', async () => {
    const { fixture, el, router } = create();
    vi.mocked(router.navigate).mockRestore();
    await router.navigateByUrl('/courses');
    fixture.detectChanges();
    expect(tab(el, 'Courses').classList.contains('is-active')).toBe(true);
    expect(tab(el, 'Home').classList.contains('is-active')).toBe(false);
  });

  it('goes to the people page for the role and tells the shell', () => {
    const { fixture, el, navigate } = create('organization');
    const navigated = vi.fn();
    fixture.componentInstance.navigated.subscribe(navigated);

    tab(el, 'Directory').click();

    expect(navigated).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(['/people/teachers']);
  });

  it('sends students to the students directory', () => {
    const { el, navigate } = create('student');
    tab(el, 'Directory').click();
    expect(navigate).toHaveBeenCalledWith(['/people/students']);
  });
});
