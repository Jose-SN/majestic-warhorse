import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NgxSpinnerService } from 'ngx-spinner';

import { SpinnerInterceptor } from './spinner.interceptor';

describe('SpinnerInterceptor', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        SpinnerInterceptor,
        provideRouter([]),
        { provide: NgxSpinnerService, useValue: jasmine.createSpyObj('NgxSpinnerService', ['show', 'hide']) },
      ],
    });
  });

  it('should be created', () => {
    expect(TestBed.inject(SpinnerInterceptor)).toBeTruthy();
  });
});
