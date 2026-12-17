import type { MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { EffectsModule } from '@ngrx/effects';
import { StoreModule } from '@ngrx/store';
import { delay, firstValueFrom, of, throwError, timer, mergeMap } from 'rxjs';
import { MediaUrlApiService } from '@web-app/services/api-service/media-url-api.service';
import { MediaUrlEffects } from './media-url.effects';
import { MediaUrlFacade } from './media-url.facade';

describe('MediaUrlFacade', () => {
  let api: MockedObject<MediaUrlApiService>;
  let facade: MediaUrlFacade;

  beforeEach(() => {
    api = {
      getSignedUrl: vi.fn().mockName('MediaUrlApiService.getSignedUrl'),
    } as unknown as typeof api;
    TestBed.configureTestingModule({
      imports: [StoreModule.forRoot({}), EffectsModule.forRoot([MediaUrlEffects])],
      providers: [{ provide: MediaUrlApiService, useValue: api }],
    });
    facade = TestBed.inject(MediaUrlFacade);
  });

  it('returns the signed url the api minted', async () => {
    const signed = { url: 'signed://x', expiresIn: 900, expiresAt: null };
    api.getSignedUrl.mockReturnValue(of(signed).pipe(delay(0)));

    const result = await firstValueFrom(
      facade.getSignedUrl({ fileUrl: 'video-file/v.mp4', courseId: 'c1' })
    );

    expect(api.getSignedUrl).toHaveBeenCalledWith({ fileUrl: 'video-file/v.mp4', courseId: 'c1' });
    expect(result).toEqual(signed);
  });

  it('surfaces a failed request as an error', async () => {
    api.getSignedUrl.mockReturnValue(
      timer(0).pipe(mergeMap(() => throwError(() => new Error('denied'))))
    );

    await expect(firstValueFrom(facade.getSignedUrl({ key: 'k' }))).rejects.toThrow();
  });
});
