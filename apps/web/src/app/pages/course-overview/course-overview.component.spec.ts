import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAppTesting } from '@web-testing/app-test-providers';

import { IamFacade } from '@shared-services/store/iam/iam.facade';
import { CourseOverviewComponent } from './course-overview.component';

describe('CourseOverviewComponent', () => {
  let component: CourseOverviewComponent;
  let fixture: ComponentFixture<CourseOverviewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CourseOverviewComponent],
      providers: [provideAppTesting(), { provide: IamFacade, useValue: { loadUsers: () => Promise.resolve([]) } }],
    }).compileComponents();

    fixture = TestBed.createComponent(CourseOverviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
