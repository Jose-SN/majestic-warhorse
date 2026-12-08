import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { ChatFacade } from 'src/app/store/chat/chat.facade';
import { CommonService } from 'src/app/shared/services/common.service';
import { AiModeComponent } from './ai-mode.component';

describe('AiModeComponent ?q= pre-fill', () => {
  let chat: jasmine.SpyObj<ChatFacade>;

  function create(params: Record<string, string>): AiModeComponent {
    chat = jasmine.createSpyObj<ChatFacade>('ChatFacade', [
      'listConversations',
      'askStream',
      'getConversation',
      'deleteConversation',
    ]);
    chat.listConversations.and.returnValue(of([]));

    TestBed.configureTestingModule({
      imports: [AiModeComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(params) } } },
        { provide: ChatFacade, useValue: chat },
        { provide: CommonService, useValue: { loginedUserInfo: {}, openToaster: () => undefined } },
        { provide: SessionFacade, useValue: { loginType: () => 'student', activeOrganizationName: () => '' } },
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
