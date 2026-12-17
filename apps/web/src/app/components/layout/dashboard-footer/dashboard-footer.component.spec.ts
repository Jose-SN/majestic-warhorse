import { TestBed } from '@angular/core/testing';
import { AppService } from '@web-app/shared/services/app.service';
import { DashboardFooterComponent } from './dashboard-footer.component';

describe('DashboardFooterComponent', () => {
  it('shows the copyright line, a link to the PetaxAI site and the app version', () => {
    TestBed.configureTestingModule({
      imports: [DashboardFooterComponent],
      providers: [{ provide: AppService, useValue: { getAppVersion: () => '9.9.9' } }],
    });
    const fixture = TestBed.createComponent(DashboardFooterComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const link = el.querySelector('a')!;

    expect(link.getAttribute('href')).toBe('https://petaxai.com');
    expect(link.getAttribute('rel')).toContain('noopener');
    expect(el.textContent).toContain(`${new Date().getFullYear()} All Rights Reserved`);
    expect(el.textContent).toContain('App Version: 9.9.9');
  });
});
