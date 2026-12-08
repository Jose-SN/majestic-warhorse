import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CommonSearchProfileComponent } from './common-search-profile.component';

describe('CommonSearchProfileComponent', () => {
  let component: CommonSearchProfileComponent;
  let fixture: ComponentFixture<CommonSearchProfileComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CommonSearchProfileComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(CommonSearchProfileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
