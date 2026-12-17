import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAppTesting } from '@web-testing/app-test-providers';

import { CommonSliderComponent } from './common-slider.component';

describe('CommonSliderComponent', () => {
  let component: CommonSliderComponent;
  let fixture: ComponentFixture<CommonSliderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommonSliderComponent],
      providers: [provideAppTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(CommonSliderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
