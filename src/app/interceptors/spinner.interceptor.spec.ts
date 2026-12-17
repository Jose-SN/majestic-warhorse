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
        {
          provide: NgxSpinnerService,
          useValue: {
            show: vi.fn().mockName('NgxSpinnerService.show'),
            hide: vi.fn().mockName('NgxSpinnerService.hide'),
          },
        },
      ],
    });
  });

  it('should be created', () => {
    expect(TestBed.inject(SpinnerInterceptor)).toBeTruthy();
  });
});
