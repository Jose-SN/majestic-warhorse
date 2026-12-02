import { ChangeDetectionStrategy, Component, OnChanges, OnDestroy, OnInit, SimpleChanges, input, signal } from '@angular/core';
import { SessionFacade } from 'src/app/store/session/session.facade';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import { CommonSearchProfileComponent } from 'src/app/components/common-search-profile/common-search-profile.component';
import { QuestionnaireApiService } from 'src/app/services/api-service/questionnaire-api.service';
import { CommonService } from 'src/app/shared/services/common.service';
import { ConfirmationPopupService } from 'src/app/shared/confirmation-popup/confirmation-popup.service';
import { TOASTER_MESSAGE_TYPE } from 'src/app/shared/toaster/toaster-info';
import { IQuestion, IQuestionCreate, IQuestionOption } from './model/question.model';

@Component({
  selector: 'app-questionnaire',
  imports: [FormsModule, CommonModule],
  templateUrl: './questionnaire.component.html',
  styleUrl: './questionnaire.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestionnaireComponent implements OnInit, OnChanges, OnDestroy {
  readonly courseId = input<string>('');
  private destroy$ = new Subject<void>();
  readonly questionsList = signal<IQuestion[]>([]);
  public userRole: string = '';
  public isTeacher: boolean = false;

  // Teacher form fields - matches question table structure
  public newQuestion: Partial<IQuestion> & { options?: IQuestionOption[] } = {
    question: '',
    type: 'text',
    options: [],
  };
  public newOption = '';
  public editingOptionIndex: number | null = null;
  public editingOption = '';
  public editingQuestionId: string | null = null;
  public expandedQuestionId: string | null = null;
  public isOrganization: boolean = false;
  readonly questionsLoading = signal(false);
  readonly questionsLoadError = signal(false);

  readonly questionVectors = [
    { value: 'radio', label: 'Multiple Choice', icon: 'checklist' },
    { value: 'checkbox', label: 'Multi Select', icon: 'fact_check' },
    { value: 'text', label: 'Text Response', icon: 'short_text' },
    { value: 'textarea', label: 'Long Form', icon: 'notes' },
    { value: 'dropdown', label: 'Dropdown', icon: 'arrow_drop_down_circle' },
  ];

  get needsOptions(): boolean {
    return ['radio', 'checkbox', 'dropdown'].includes((this.newQuestion.type ?? '').toLowerCase());
  }

  constructor(
    private session: SessionFacade,
    private questionnaireApiService: QuestionnaireApiService,
    public commonService: CommonService,
    private confirmationPopupService: ConfirmationPopupService
  ) {}

  ngOnInit() {
    this.userRole = this.commonService?.loginedUserInfo?.role ?? '';
    this.isTeacher = ['organization', 'teacher'].includes(this.userRole);
    this.isOrganization = this.session.loginType() === 'organization';
    this.loadQuestions();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['courseId'] && !changes['courseId'].firstChange) {
      this.loadQuestions();
    }
  }

  loadQuestions() {
    const courseId = this.courseId()?.trim();
    if (!courseId) {
      this.questionsList.set([]);
      this.questionsLoading.set(false);
      this.questionsLoadError.set(false);
      return;
    }

    this.questionsLoading.set(true);
    this.questionsLoadError.set(false);
    this.questionnaireApiService
      .getQuestionsByCourse(courseId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (questionsList) => {
          const rawList = questionsList ?? [];
          this.questionsList.set(
            [...rawList].sort((a: any, b: any) => {
              const dateA = a.creation_date || a.creationDate || a.created_at || a.createdAt || '';
              const dateB = b.creation_date || b.creationDate || b.created_at || b.createdAt || '';
              if (!dateA) return 1;
              if (!dateB) return -1;
              return new Date(dateA).getTime() - new Date(dateB).getTime();
            })
          );
          this.questionsLoading.set(false);
        },
        error: () => {
          this.questionsList.set([]);
          this.questionsLoading.set(false);
          this.questionsLoadError.set(true);
        },
      });
  }

  // Teacher methods
  addOption() {
    const text = (this.newOption || '').trim();
    if (!text) {
      this.confirmationPopupService.showAlert('Please enter an option');
      return;
    }
    if (!this.newQuestion.options) {
      this.newQuestion.options = [];
    }
    this.newQuestion.options!.push({
      label: text,
      value: text.replace(/\s/g, ''),
    });
    this.newOption = '';
  }

  removeOption(index: number) {
    this.newQuestion.options?.splice(index, 1);
    if (this.editingOptionIndex === index) {
      this.cancelEditOption();
    } else if (this.editingOptionIndex !== null && this.editingOptionIndex > index) {
      this.editingOptionIndex = this.editingOptionIndex - 1;
    }
  }

  editOption(index: number) {
    this.editingOptionIndex = index;
    const opts = this.newQuestion.options;
    this.editingOption = opts?.[index]?.label ?? '';
  }

  saveOption(index: number) {
    const text = (this.editingOption || '').trim();
    if (!text) {
      this.confirmationPopupService.showAlert('Please enter an option');
      return;
    }
    const opts = this.newQuestion.options;
    if (opts) opts[index] = { label: text, value: text.replace(/\s/g, '') };
    this.cancelEditOption();
  }

  cancelEditOption() {
    this.editingOptionIndex = null;
    this.editingOption = '';
  }

  editQuestion(question: IQuestion) {
    if (!question.id) return;
    this.editingQuestionId = question.id;
    this.newQuestion = {
      question: question.question ?? '',
      type: (question.type ?? 'text').toLowerCase(),
      options: question.options ? [...question.options] : [],
    };
    this.newOption = '';
    this.cancelEditOption();
    document.querySelector('.qf-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  shortQuestionId(question: IQuestion, index: number): string {
    const raw = question.id || String(index + 1);
    return `ID_${raw.slice(-4).toUpperCase()}`;
  }

  cancelEditQuestion() {
    this.editingQuestionId = null;
    this.resetQuestionForm();
  }

  toggleQuestionExpand(question: IQuestion) {
    const id = question.id ?? '';
    this.expandedQuestionId = this.expandedQuestionId === id ? null : id;
  }

  isQuestionExpanded(question: IQuestion): boolean {
    const id = question.id ?? '';
    return this.expandedQuestionId === id;
  }

  deleteQuestion(question: IQuestion) {
    if (!question.id) return;
    this.confirmationPopupService
      .showConfirm(
        'Are you sure you want to delete this question?',
        'Delete Question',
        'Delete',
        'Cancel'
      )
      .then((confirmed) => {
        if (confirmed) {
          this.questionnaireApiService
            .deleteQuestion(question.id!)
            .pipe(takeUntil(this.destroy$))
            .subscribe({
              next: () => {
                this.commonService.openToaster({
                  message: 'Question deleted successfully!',
                  messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
                });
                if (this.editingQuestionId === question.id) {
                  this.cancelEditQuestion();
                }
                if (this.expandedQuestionId === question.id) {
                  this.expandedQuestionId = null;
                }
                this.loadQuestions();
              },
              error: (error) => {
                console.error('Error deleting question:', error);
                this.commonService.openToaster({
                  message: 'Error deleting question. Please try again.',
                  messageType: TOASTER_MESSAGE_TYPE.ERROR,
                });
              },
            });
        }
      });
  }

  createQuestion() {
    if (!this.newQuestion.question) {
      this.confirmationPopupService.showAlert('Please enter a question');
      return;
    }

    // Validate options for Radio, Checkbox, and Dropdown
    const needsOptions = ['radio', 'checkbox', 'dropdown'].includes(
      (this.newQuestion.type ?? '').toLowerCase()
    );
    if (needsOptions && (!this.newQuestion.options || this.newQuestion.options.length === 0)) {
      this.confirmationPopupService.showAlert(
        'Please add at least one option for this question type'
      );
      return;
    }

    const courseId =
      this.courseId() || (this.commonService.loginedUserInfo as any)?.selectedCourseId;
    const createdBy = this.commonService.loginedUserInfo?.id;
    if (!courseId || !createdBy) {
      this.confirmationPopupService.showAlert(
        'Course context or user not found. Please open the questionnaire from a course.'
      );
      return;
    }

    const typeMap: Record<string, string> = {
      text: 'Textbox',
      textarea: 'Textarea',
      radio: 'Radio',
      checkbox: 'Checkbox',
      dropdown: 'Dropdown',
    };
    const questionData: IQuestionCreate = {
      course_id: courseId as string,
      created_by: createdBy!,
      question: this.newQuestion.question,
      type: typeMap[this.newQuestion.type ?? 'text'] ?? 'Textbox',
      options: needsOptions ? (this.newQuestion.options ?? []) : [],
    };

    if (this.editingQuestionId) {
      this.questionnaireApiService
        .updateQuestion(this.editingQuestionId, questionData)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.commonService.openToaster({
              message: 'Question updated successfully!',
              messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
            });
            this.cancelEditQuestion();
            this.loadQuestions();
          },
          error: (error) => {
            console.error('Error updating question:', error);
            this.commonService.openToaster({
              message: 'Error updating question. Please try again.',
              messageType: TOASTER_MESSAGE_TYPE.ERROR,
            });
          },
        });
    } else {
      this.questionnaireApiService
        .createQuestion(questionData)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: () => {
            this.commonService.openToaster({
              message: 'Question created successfully!',
              messageType: TOASTER_MESSAGE_TYPE.SUCCESS,
            });
            this.resetQuestionForm();
            this.loadQuestions();
          },
          error: (error) => {
            console.error('Error creating question:', error);
            this.commonService.openToaster({
              message: 'Error creating question. Please try again.',
              messageType: TOASTER_MESSAGE_TYPE.ERROR,
            });
          },
        });
    }
  }

  resetQuestionForm() {
    this.editingQuestionId = null;
    this.newQuestion = {
      question: '',
      type: 'text',
      options: [],
    };
    this.newOption = '';
  }

  /** Format question type for display (e.g. "text" -> "Textbox") */
  getQuestionTypeLabel(type?: string): string {
    const map: Record<string, string> = {
      text: 'Textbox',
      textarea: 'Textarea',
      radio: 'Radio',
      checkbox: 'Checkbox',
      dropdown: 'Dropdown',
      Textbox: 'Textbox',
      Textarea: 'Textarea',
      Radio: 'Radio',
      Checkbox: 'Checkbox',
      Dropdown: 'Dropdown',
    };
    return map[type ?? ''] ?? (type || 'Textbox');
  }

  seachTextHandler(searchText: string) {}

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
