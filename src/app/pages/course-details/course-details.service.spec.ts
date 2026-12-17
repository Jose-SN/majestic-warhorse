import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { StoreModule } from '@ngrx/store';

import { CourseDetailsService } from './course-details.service';

describe('CourseDetailsService', () => {
  let service: CourseDetailsService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, StoreModule.forRoot({})],
    });
    service = TestBed.inject(CourseDetailsService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
