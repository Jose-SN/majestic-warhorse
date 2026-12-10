import { TestBed } from '@angular/core/testing';
import { ClassPrepComponent } from './class-prep.component';

describe('ClassPrepComponent', () => {
  const liveClass = { id: 'a', courseId: 'c', title: 'Fractions', scheduledStart: '2026-12-10T10:00:00Z', status: 'scheduled', provider: 'demo' };
  const resource = (url: string, title: string) => ({ id: title, liveClassId: 'a', title, url, kind: 'link', createdAt: '' });

  function render(resources: unknown[]): HTMLElement {
    const fixture = TestBed.createComponent(ClassPrepComponent);
    fixture.componentRef.setInput('liveClass', liveClass);
    fixture.componentRef.setInput('resources', resources);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('says where resources will appear when there are none', () => {
    expect(render([]).textContent).toContain('will show here');
  });

  it('lists safe links only', () => {
    const el = render([resource('https://example.com/a', 'Notes'), resource('javascript:alert(1)', 'Bad')]);
    expect(el.querySelectorAll('a').length).toBe(1);
    expect(el.textContent).not.toContain('Bad');
  });
});
