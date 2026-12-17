import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { LibraryPageComponent } from './library-page.component';
import { LibraryService } from './library.service';
import { LibraryFileItem, LibraryStats } from './models/library.models';
import { DemoModeService } from 'src/app/shared/services/demo-mode.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { SessionFacade } from 'src/app/store/session/session.facade';

describe('LibraryPageComponent', () => {
  const file = (id: string, over: Partial<LibraryFileItem> = {}): LibraryFileItem => ({
    id,
    name: id,
    extension: 'pdf',
    category: 'document',
    mimeType: 'application/pdf',
    sizeBytes: 2048,
    uploadedById: 'u1',
    uploadedByName: 'Jose',
    uploadedAt: '2026-12-01T10:00:00Z',
    visibility: 'organization',
    status: 'ready',
    ...over,
  });
  const stats: LibraryStats = {
    quotaGb: 100,
    usedGb: 14.8,
    remainingGb: 85.2,
    percentUsed: 15,
    videos: { count: 9, sizeGb: 11.2 },
    documents: { count: 24, sizeGb: 2.9 },
    images: { count: 6, sizeGb: 0.4 },
    others: { count: 10, sizeGb: 0.3 },
  };

  function create(items: LibraryFileItem[], role = 'organization') {
    const service = {
      getStats: vi.fn().mockReturnValue(of(stats)),
      getFiles: vi
        .fn()
        .mockReturnValue(of({ items, page: 1, totalPages: 1, totalItems: items.length })),
      getUserUsage: vi.fn().mockReturnValue(of([])),
      canDelete: () => true,
      deleteFile: vi.fn().mockReturnValue(of(undefined)),
      validateFile: () => null,
      formatBytes: (b: number) => `${b} B`,
      visibilityLabel: () => 'Organization',
      statusLabel: (s?: string) => s ?? '—',
      needsIngestPolling: () => false,
      resetDemoData: () => {},
    };
    TestBed.configureTestingModule({
      imports: [LibraryPageComponent],
      providers: [
        { provide: LibraryService, useValue: service },
        {
          provide: DemoModeService,
          useValue: {
            demoLoading$: of(false),
            demoMode$: new BehaviorSubject(false),
            isDemoMode: false,
            isDemoLoading: false,
          },
        },
        {
          provide: CommonService,
          useValue: {
            loginedUserInfo: { id: 'u1', role },
            transformText: (t: string) => t,
            openToaster: () => {},
          },
        },
        { provide: SessionFacade, useValue: { loginType: () => role } },
        { provide: Router, useValue: { navigate: () => Promise.resolve(true) } },
        {
          provide: ActivatedRoute,
          useValue: {
            queryParamMap: of(convertToParamMap({})),
            snapshot: { queryParamMap: convertToParamMap({}) },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    return { fixture, service, el: fixture.nativeElement as HTMLElement };
  }

  it('lists files and opens the first in the inspector', () => {
    const { el } = create([
      file('Syllabus'),
      file('Lecture', { extension: 'mp4', category: 'video' }),
    ]);
    expect(el.querySelectorAll('[data-testid="file-row"]').length).toBe(2);
    expect(el.querySelector('[data-testid="inspector-name"]')?.textContent).toContain(
      'Syllabus.pdf'
    );
  });

  it('switches the inspector when another row is clicked', () => {
    const { fixture, el } = create([
      file('Syllabus'),
      file('Lecture', { extension: 'mp4', category: 'video' }),
    ]);
    el.querySelectorAll<HTMLElement>('[data-testid="file-row"]')[1].click();
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="inspector-name"]')?.textContent).toContain(
      'Lecture.mp4'
    );
  });

  it('reports the AI indexing status of each file', () => {
    const { el } = create([
      file('a', { status: 'ready' }),
      file('b', { status: 'processing' }),
      file('c', { status: 'failed' }),
      file('d', { status: undefined }),
    ]);
    const labels = Array.from(el.querySelectorAll('[data-testid="ai-state"]')).map((c) =>
      c.textContent?.trim()
    );
    expect(labels).toEqual(['Indexed', 'Indexing', 'Failed', 'Not indexed']);
  });

  it('shows an empty inspector and message when there are no files', () => {
    const { el } = create([]);
    expect(el.querySelector('[data-testid="inspector-name"]')).toBeNull();
    expect(el.textContent).toContain('Select a file to preview it');
  });

  it('shows storage figures from the stats', () => {
    const { el } = create([file('a')]);
    const storage = el.querySelector('[data-testid="stat-storage"]')?.textContent ?? '';
    expect(storage).toContain('14.8 / 100 GB');
    expect(storage).toContain('85.2 GB free');
  });

  it('gives only organizations the select and bulk-delete controls', () => {
    const org = create([file('a')]);
    expect(org.el.querySelector('input[aria-label="Select all on page"]')).not.toBeNull();
    TestBed.resetTestingModule();
    const student = create([file('a')], 'student');
    expect(student.el.querySelector('input[aria-label="Select all on page"]')).toBeNull();
  });

  it('opens the full preview from the inspector', () => {
    const { fixture, el } = create([file('Syllabus')]);
    el.querySelector<HTMLButtonElement>('[data-testid="open-preview"]')!.click();
    fixture.detectChanges();
    expect(el.querySelector('[role="dialog"]')?.textContent).toContain('Syllabus.pdf');
  });
});
