import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FileViwerComponent } from './file-viwer.component';
import { IModelInfo } from '../common-dialog/model/popupmodel';

describe('FileViwerComponent', () => {
  let fixture: ComponentFixture<FileViwerComponent>;

  function render(url: string): HTMLIFrameElement {
    fixture.componentRef.setInput('popupModelInfo', { url } as IModelInfo);
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('iframe');
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [FileViwerComponent] }).compileComponents();
    fixture = TestBed.createComponent(FileViwerComponent);
  });

  it('shows a pdf directly', () => {
    expect(render('https://cdn.example.com/notes.pdf').src).toBe(
      'https://cdn.example.com/notes.pdf'
    );
  });

  it('opens office documents in the Office web viewer', () => {
    const src = render('https://cdn.example.com/slides.pptx').src;
    expect(src.startsWith('https://view.officeapps.live.com/op/embed.aspx?src=')).toBe(true);
    expect(src).toContain('slides.pptx');
  });
});
