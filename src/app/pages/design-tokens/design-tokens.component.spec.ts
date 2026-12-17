import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DesignTokensComponent } from './design-tokens.component';
import { ALL_TOKEN_GROUPS } from './design-tokens.data';

describe('DesignTokensComponent', () => {
  let fixture: ComponentFixture<DesignTokensComponent>;

  beforeEach(async () => {
    document.documentElement.style.setProperty('--ds-card-padding', '23px');
    await TestBed.configureTestingModule({ imports: [DesignTokensComponent] }).compileComponents();
    fixture = TestBed.createComponent(DesignTokensComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => document.documentElement.style.removeProperty('--ds-card-padding'));

  it('renders one section per token group', () => {
    const sections = fixture.nativeElement.querySelectorAll('section');
    expect(sections.length).toBe(ALL_TOKEN_GROUPS.length);
  });

  it('shows the value the stylesheet resolves for a token', () => {
    const rows = Array.from<HTMLTableRowElement>(
      fixture.nativeElement.querySelectorAll('tbody tr')
    );
    const row = rows.find(
      (r) => r.textContent?.includes('--ds-card-padding') && !r.textContent.includes('-lg')
    );
    expect(row?.textContent).toContain('23px');
  });

  it('marks a token the styles do not define', () => {
    expect(fixture.componentInstance.value('--ds-token-that-does-not-exist')).toBe('not set');
  });

  it('lists every token at most once across groups', () => {
    const names = ALL_TOKEN_GROUPS.flatMap((g) => g.rows.map((r) => r.token));
    expect(new Set(names).size).toBe(names.length);
  });
});
