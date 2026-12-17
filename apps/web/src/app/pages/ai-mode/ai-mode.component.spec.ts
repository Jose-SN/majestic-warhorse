import type { MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { SessionFacade } from '@shared-services/store/session/session.facade';
import { ChatFacade } from '@shared-services/store/chat/chat.facade';
import { CommonService } from '@web-app/shared/services/common.service';
import { AiModeComponent } from './ai-mode.component';

describe('AiModeComponent ?q= pre-fill', () => {
  let chat: MockedObject<ChatFacade>;

  function create(params: Record<string, string>): AiModeComponent {
    chat = {
      listConversations: vi.fn().mockName('ChatFacade.listConversations'),
      askStream: vi.fn().mockName('ChatFacade.askStream'),
      getConversation: vi.fn().mockName('ChatFacade.getConversation'),
      deleteConversation: vi.fn().mockName('ChatFacade.deleteConversation'),
    } as unknown as typeof chat;
    chat.listConversations.mockReturnValue(of([]));

    TestBed.configureTestingModule({
      imports: [AiModeComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(params) } },
        },
        { provide: ChatFacade, useValue: chat },
        { provide: CommonService, useValue: { loginedUserInfo: {}, openToaster: () => undefined } },
        {
          provide: SessionFacade,
          useValue: { loginType: () => 'student', activeOrganizationName: () => '' },
        },
      ],
    }).overrideComponent(AiModeComponent, { set: { template: '' } });

    const component = TestBed.createComponent(AiModeComponent).componentInstance;
    component.ngOnInit();
    return component;
  }

  it('pre-fills the trimmed question without sending it', () => {
    const component = create({ q: '  Explain gradient descent  ' });

    expect(component.query).toBe('Explain gradient descent');
    expect(chat.askStream).not.toHaveBeenCalled();
  });

  it('caps a very long question at 2000 characters', () => {
    expect(create({ q: 'x'.repeat(2500) }).query.length).toBe(2000);
  });

  it('leaves the question empty without q', () => {
    expect(create({}).query).toBe('');
  });
});

describe('AiModeComponent split workspace', () => {
  let el: HTMLElement;
  let component: AiModeComponent;
  let fixture: import('@angular/core/testing').ComponentFixture<AiModeComponent>;

  const threads = [
    {
      id: 't1',
      title: 'Weakest topics quiz prep',
      created_at: '2026-12-14T10:00:00Z',
      updated_at: '2026-12-14T10:00:00Z',
    },
    {
      id: 't2',
      title: 'SQL joins practice plan',
      created_at: '2026-12-11T10:00:00Z',
      updated_at: '2026-12-11T10:00:00Z',
    },
  ];

  beforeEach(() => {
    const chat = {
      listConversations: vi.fn().mockName('ChatFacade.listConversations'),
      askStream: vi.fn().mockName('ChatFacade.askStream'),
      getConversation: vi.fn().mockName('ChatFacade.getConversation'),
      deleteConversation: vi.fn().mockName('ChatFacade.deleteConversation'),
    };
    chat.listConversations.mockReturnValue(of(threads) as never);

    TestBed.configureTestingModule({
      imports: [AiModeComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({}) } },
        },
        { provide: ChatFacade, useValue: chat },
        {
          provide: CommonService,
          useValue: { loginedUserInfo: { firstName: 'Ada' }, openToaster: () => undefined },
        },
        {
          provide: SessionFacade,
          useValue: { loginType: () => 'student', activeOrganizationName: () => '' },
        },
      ],
    });
    fixture = TestBed.createComponent(AiModeComponent);
    component = fixture.componentInstance;
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  const text = (selector: string) => el.querySelector(selector)?.textContent ?? '';

  it('shows history, conversation and quick starters panes', () => {
    expect(el.querySelector('[aria-label="Chat history"]')).toBeTruthy();
    expect(el.querySelector('[aria-label="Conversation"]')).toBeTruthy();
    expect(el.querySelector('[aria-label="Quick starters"]')).toBeTruthy();
    expect(text('[aria-label="Chat history"]')).toContain('SQL joins practice plan');
    expect(text('[data-testid="history-count"]').trim()).toBe('2');
  });

  it('greets the learner before a chat starts', () => {
    expect(text('[aria-label="Conversation"]')).toContain('Ready to learn, Ada?');
  });

  it('puts a quick starter into the prompt', () => {
    const starter = Array.from(
      el.querySelectorAll<HTMLButtonElement>('[aria-label="Quick starters"] button')
    ).find((b) => b.textContent?.includes('Course match'))!;
    starter.click();

    expect(component.query).toBe('Recommend courses based on my learning progress');
  });
});
