import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAppTesting } from '@web-testing/app-test-providers';

import { EditAccountComponent } from './edit-account.component';

describe('EditAccountComponent', () => {
  let component: EditAccountComponent;
  let fixture: ComponentFixture<EditAccountComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditAccountComponent],
      providers: [provideAppTesting()],
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(EditAccountComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
