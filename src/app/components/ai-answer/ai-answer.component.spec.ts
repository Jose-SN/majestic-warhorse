import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AiLearningFacade } from 'src/app/store/ai-learning/ai-learning.facade';
import { AiAnswerComponent } from './ai-answer.component';

describe('AiAnswerComponent', () => {
  let fixture: ComponentFixture<AiAnswerComponent>;
  let facade: jasmine.SpyObj<AiLearningFacade>;

  beforeEach(async () => {
    facade = jasmine.createSpyObj<AiLearningFacade>('AiLearningFacade', ['reportResponse']);
    await TestBed.configureTestingModule({
      imports: [AiAnswerComponent],
      providers: [{ provide: AiLearningFacade, useValue: facade }],
    }).compileComponents();

    fixture = TestBed.createComponent(AiAnswerComponent);
    fixture.componentRef.setInput('feature', 'tutor');
    fixture.componentRef.setInput('courseId', 'c1');
    fixture.componentRef.setInput('text', 'Chlorophyll absorbs light [S2].');
    fixture.componentRef.setInput('citations', [
      {
        ref: 'S2',
        kind: 'lesson',
        fileId: 'f1',
        fileName: 'Light',
        chapterTitle: 'Intro',
        excerpt: 'Chlorophyll absorbs light.',
      },
    ]);
    fixture.detectChanges();
  });

  it('labels the output as AI-generated and lists its sources', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('AI-generated');
    expect(el.textContent).toContain('[S2]');
    expect(el.textContent).toContain('Intro › Light');
  });

  it('sends a report with the response excerpt', () => {
    facade.reportResponse.and.returnValue(
      of({ id: 'r1', feature: 'tutor', reason: 'incorrect', status: 'open', createdAt: '' })
    );
    const component = fixture.componentInstance;
    component.reporting.set(true);
    component.reportForm.setValue({ reason: 'not_grounded', comment: ' wrong lesson ' });
    component.submitReport();

    expect(facade.reportResponse).toHaveBeenCalledWith({
      courseId: 'c1',
      feature: 'tutor',
      reason: 'not_grounded',
      comment: 'wrong lesson',
      responseExcerpt: 'Chlorophyll absorbs light [S2].',
    });
    expect(component.reported()).toBeTrue();
  });

  it('shows the error when reporting fails', () => {
    facade.reportResponse.and.returnValue(throwError(() => ({ message: 'Unknown reason' })));
    fixture.componentInstance.submitReport();
    expect(fixture.componentInstance.reportError()).toBe('Unknown reason');
    expect(fixture.componentInstance.reported()).toBeFalse();
  });
});
