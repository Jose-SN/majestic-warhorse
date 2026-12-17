import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DocumentViewerComponent } from './document-viewer.component';

describe('DocumentViewerComponent', () => {
  let fixture: ComponentFixture<DocumentViewerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [DocumentViewerComponent] }).compileComponents();
    fixture = TestBed.createComponent(DocumentViewerComponent);
  });

  it('embeds the document url in an iframe', () => {
    fixture.componentRef.setInput('url', 'https://example.com/lesson.pdf');
    fixture.detectChanges();
    const frame: HTMLIFrameElement = fixture.nativeElement.querySelector('iframe');
    expect(frame.src).toBe('https://example.com/lesson.pdf');
  });

  it('follows the url when it changes', () => {
    fixture.componentRef.setInput('url', 'https://example.com/a.pdf');
    fixture.detectChanges();
    fixture.componentRef.setInput('url', 'https://example.com/b.pdf');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('iframe').src).toBe('https://example.com/b.pdf');
  });
});
