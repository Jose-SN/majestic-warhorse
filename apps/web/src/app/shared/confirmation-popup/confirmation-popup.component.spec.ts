import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmationPopupComponent } from './confirmation-popup.component';
import { IConfirmationPopupConfig } from './confirmation-popup.model';

describe('ConfirmationPopupComponent', () => {
  let fixture: ComponentFixture<ConfirmationPopupComponent>;
  let results: boolean[];

  function open(config: IConfirmationPopupConfig): HTMLElement {
    fixture.componentRef.setInput('config', config);
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('[role="dialog"]') as HTMLElement;
  }

  beforeEach(() => {
    results = [];
    fixture = TestBed.createComponent(ConfirmationPopupComponent);
    fixture.componentInstance.result.subscribe((value) => results.push(value));
  });

  it('names the dialog after its title', () => {
    const dialog = open({
      type: 'confirm',
      title: 'Delete course',
      message: 'This cannot be undone.',
    });
    const title = fixture.nativeElement.querySelector('#confirmation-title') as HTMLElement;

    expect(dialog.getAttribute('aria-labelledby')).toBe('confirmation-title');
    expect(title.textContent).toContain('Delete course');
  });

  it('cancels a confirm dialog on Escape', () => {
    const dialog = open({ type: 'confirm', title: 'Delete course', message: 'Sure?' });

    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(results).toEqual([false]);
  });

  it('acknowledges an alert on Escape', () => {
    const dialog = open({ type: 'alert', title: 'Heads up', message: 'Saved.' });

    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(results).toEqual([true]);
  });

  it('moves focus into the dialog when it opens', async () => {
    // jsdom has no layout, so the CDK focus trap would treat every element as hidden.
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
    const dialog = open({ type: 'confirm', title: 'Delete course', message: 'Sure?' });

    await fixture.whenStable();

    expect(dialog.contains(document.activeElement)).toBe(true);
  });
});
