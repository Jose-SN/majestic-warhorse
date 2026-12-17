import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PrivacySettingsComponent } from './privacy-settings.component';
import { LogoutService } from '@web-app/core/auth/logout.service';
import { CommonService } from '@web-app/shared/services/common.service';
import { PrivacyFacade } from '@shared-services/store/privacy/privacy.facade';

describe('PrivacySettingsComponent', () => {
  function create() {
    const facade = {
      busy$: of(false),
      exportData: vi.fn().mockReturnValue(of({ data: { assessmentAttempts: [] } })),
      deleteData: vi.fn().mockReturnValue(of({})),
    };
    const logout = { logOutApplication: vi.fn() };
    TestBed.configureTestingModule({
      imports: [PrivacySettingsComponent],
      providers: [
        { provide: PrivacyFacade, useValue: facade },
        { provide: LogoutService, useValue: logout },
        {
          provide: CommonService,
          useValue: { loginedUserInfo: { id: 'u1' }, openToaster: vi.fn() },
        },
      ],
    });
    const fixture = TestBed.createComponent(PrivacySettingsComponent);
    fixture.detectChanges();
    return { fixture, facade, logout, el: fixture.nativeElement as HTMLElement };
  }

  const click = (el: HTMLElement, id: string) =>
    el.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`)?.click();

  it('lists what an export contains', () => {
    const { el } = create();
    expect(el.querySelectorAll('[data-testid="data-category"]').length).toBeGreaterThan(0);
  });

  it('fetches the export for the signed-in user when downloading the archive', () => {
    const { el, facade } = create();
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
    vi.spyOn(URL, 'revokeObjectURL');
    vi.spyOn(HTMLAnchorElement.prototype, 'click');
    click(el, 'export-json');
    expect(facade.exportData).toHaveBeenCalledWith('u1');
  });

  it('builds the responses CSV from the same export', () => {
    const { el, facade } = create();
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
    vi.spyOn(URL, 'revokeObjectURL');
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click');
    click(el, 'export-csv');
    expect(facade.exportData).toHaveBeenCalledWith('u1');
    expect(anchorClick).toHaveBeenCalledTimes(1);
  });

  it('only deletes after DELETE is typed, then signs out', async () => {
    const { fixture, el, facade, logout } = create();
    click(el, 'open-delete');
    fixture.detectChanges();
    const confirm = el.querySelector<HTMLButtonElement>('[data-testid="confirm-delete"]')!;
    expect(confirm.disabled).toBe(true);

    const input = el.querySelector<HTMLInputElement>('input[aria-label="Type DELETE to confirm"]')!;
    input.value = 'delete';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(confirm.disabled).toBe(false);
    confirm.click();
    expect(facade.deleteData).toHaveBeenCalledWith('u1');
    expect(logout.logOutApplication).toHaveBeenCalled();
  });
});
