import { Injectable, inject } from '@angular/core';
import { Actions } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { runAction } from '@web-app/store/shared/facade-runner';
import {
  IQuestionBank,
  IQuestionBankItem,
} from '@web-app/services/api-service/question-banks-api.service';
import { QuestionBanksActions } from './question-banks.actions';
import { selectQuestionBanks, selectQuestionBanksSaving } from './question-banks.selectors';

/** Entry point for the question-banks slice. Components inject this, never the store. */
@Injectable({ providedIn: 'root' })
export class QuestionBanksFacade {
  private readonly store = inject(Store);
  private readonly actions$ = inject(Actions);

  readonly banks$ = this.store.select(selectQuestionBanks);
  readonly saving$ = this.store.select(selectQuestionBanksSaving);

  loadBanks(organizationId?: string, courseId?: string): void {
    this.store.dispatch(QuestionBanksActions.load({ organizationId, courseId }));
  }

  /** One-shot: a bank with its items. */
  detail(id: string): Observable<IQuestionBank> {
    return runAction(
      this.store,
      this.actions$,
      QuestionBanksActions.detail({ id }),
      QuestionBanksActions.detailSuccess.type,
      QuestionBanksActions.detailFailure.type,
      (action) => action['bank'] as IQuestionBank
    );
  }

  /** One-shot: create a bank. */
  create(input: Partial<IQuestionBank>): Observable<IQuestionBank> {
    return runAction(
      this.store,
      this.actions$,
      QuestionBanksActions.create({ input }),
      QuestionBanksActions.createSuccess.type,
      QuestionBanksActions.createFailure.type,
      (action) => action['bank'] as IQuestionBank
    );
  }

  /** One-shot: delete a bank. */
  remove(id: string): Observable<{ id: string }> {
    return runAction(
      this.store,
      this.actions$,
      QuestionBanksActions.remove({ id }),
      QuestionBanksActions.removeSuccess.type,
      QuestionBanksActions.removeFailure.type,
      (action) => ({ id: action['id'] as string })
    );
  }

  /** One-shot: add a question to a bank. */
  addItem(bankId: string, item: Partial<IQuestionBankItem>): Observable<IQuestionBankItem> {
    return runAction(
      this.store,
      this.actions$,
      QuestionBanksActions.addItem({ bankId, item }),
      QuestionBanksActions.addItemSuccess.type,
      QuestionBanksActions.addItemFailure.type,
      (action) => action['item'] as IQuestionBankItem
    );
  }
}
