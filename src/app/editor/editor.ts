import { DatePipe } from '@angular/common';
import {
  Component,
  ElementRef,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { Http } from '../../services/http/http';

export interface InterviewQuestion {
  id?: string;
  _id?: string;
  title: string;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  brief: string;
  description: string;
  sampleInput: string;
  sampleOutput: string;
  explanation: string;
  language: 'JavaScript' | 'TypeScript' | 'Python';
  starterCode: string;
  expectedApproach: string;
  constraints: string;
  commonMistakes: string;
  tags: string[];
  score: number;
  status: 'Draft' | 'Published' | 'Archived';
  showInProblemSelector: boolean;
  allowAiExplanation: boolean;
  allowSavedAttempts: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface AiResult {
  score: number;
  correctness: string;
  codeQuality: string;
  timeComplexity: string;
  spaceComplexity: string;
  mistakes: string[];
  betterSolution: string;
  interviewExplanation: string;
}

export interface SavedAttempt {
  id: string;
  questionId: string;
  code: string;
  createdAt: Date;
}

type LeftTab = 'problem' | 'attempts';

const SELECTED_QUESTION_KEY = 'selectedQuestion';

@Component({
  selector: 'app-editor',
  imports: [FormsModule, DatePipe],
  templateUrl: './editor.html',
  styleUrl: './editor.scss',
})
export class Editor implements OnInit {
  private readonly httpService = inject(Http);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  @ViewChild('resultSection') resultSection?: ElementRef<HTMLElement>;
  @ViewChild('gutterRef') gutterRef?: ElementRef<HTMLDivElement>;

  // Core state signals
  readonly selectedQuestion = signal<InterviewQuestion | null>(null);
  readonly userCode = signal('');
  readonly aiResult = signal<AiResult | null>(null);
  readonly savedAttempts = signal<SavedAttempt[]>([]);

  // UI state signals
  readonly activeLeftTab = signal<LeftTab>('problem');
  readonly isAnalyzing = signal(false);
  readonly analyzeError = signal<string | null>(null);
  readonly statusMessage = signal<string | null>(null);
  readonly copiedSolution = signal(false);

  // Derived signals
  readonly lineNumbers = computed(() => {
    const count = Math.max(15, this.userCode().split('\n').length);
    return Array.from({ length: count }, (_, idx) => idx + 1);
  });

  readonly canSubmit = computed(
    () =>
      !!this.selectedQuestion() &&
      !!this.userCode().trim() &&
      !this.isAnalyzing()
  );

  readonly scoreTier = computed<'high' | 'mid' | 'low'>(() => {
    const score = this.aiResult()?.score ?? 0;
    if (score >= 80) return 'high';
    if (score >= 50) return 'mid';
    return 'low';
  });

  private toastTimer?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    this.hydrateQuestion();
  }

  private hydrateQuestion(): void {
    const navState = history.state as { question?: InterviewQuestion } | null;
    const stateQuestion = navState?.question;

    if (stateQuestion) {
      this.persistSelectedQuestion(stateQuestion);
      this.initializeQuestion(stateQuestion);
      return;
    }

    const stored = this.readSelectedQuestionFromStorage();
    const routeId = this.route.snapshot.queryParamMap.get('id');

    if (stored && (!routeId || this.getQuestionId(stored) === routeId)) {
      this.initializeQuestion(stored);
      return;
    }

    // Optional: If you have a GET /questions/:id API endpoint, fetch by `routeId` here.
    if (stored) {
      this.initializeQuestion(stored);
    }
  }

  private initializeQuestion(question: InterviewQuestion): void {
    this.selectedQuestion.set(question);
    this.userCode.set(question.starterCode ?? '');
    this.aiResult.set(null);
    this.analyzeError.set(null);
    this.activeLeftTab.set('problem');

    const qId = this.getQuestionId(question);
    if (qId && question.allowSavedAttempts !== false) {
      this.loadSavedAttempts(qId);
    } else {
      this.savedAttempts.set([]);
    }
  }

  goBackToQuestions(): void {
    // Update '/questions' if your Question List component uses a different route path
    this.router.navigate(['/questions']);
  }

  setLeftTab(tab: LeftTab): void {
    this.activeLeftTab.set(tab);
  }

  onCodeChange(value: string): void {
    this.userCode.set(value);
  }

  syncScroll(textarea: HTMLTextAreaElement): void {
    if (this.gutterRef?.nativeElement) {
      this.gutterRef.nativeElement.scrollTop = textarea.scrollTop;
    }
  }

  handleEditorKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;

    event.preventDefault();
    const textarea = event.target as HTMLTextAreaElement;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const current = this.userCode();
    const updated = `${current.slice(0, start)}  ${current.slice(end)}`;

    this.userCode.set(updated);

    requestAnimationFrame(() => {
      textarea.selectionStart = textarea.selectionEnd = start + 2;
    });
  }

  resetStarterCode(): void {
    const question = this.selectedQuestion();
    if (!question) return;

    this.userCode.set(question.starterCode ?? '');
    this.aiResult.set(null);
    this.analyzeError.set(null);
    this.showToast('Starter code restored');
  }

  analyzeCode(): void {
    const question = this.selectedQuestion();
    const code = this.userCode().trim();
    if (!question || !code || this.isAnalyzing()) return;

    const aiPayload = {
      questionId: this.getQuestionId(question),
      questionTitle: question.title,
      topic: question.topic,
      difficulty: question.difficulty,
      language: question.language,
      description: question.description,
      sampleInput: question.sampleInput,
      sampleOutput: question.sampleOutput,
      expectedApproach: question.expectedApproach,
      constraints: question.constraints,
      commonMistakes: question.commonMistakes,
      userCode: this.userCode(),
    };

    this.isAnalyzing.set(true);
    this.analyzeError.set(null);

    let analyzeSubscription = this.httpService
      .analyzeCodeWithAI(aiPayload)
      .pipe(finalize(() => this.isAnalyzing.set(false)))
      .subscribe({
        next: (res: any) => {
          this.aiResult.set(res);
          requestAnimationFrame(() => {
            this.resultSection?.nativeElement.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            });
          });
        },
        error: (err: unknown) => {
          console.error('AI analysis failed:', err);
          this.analyzeError.set(
            'Unable to analyze your code right now. Please try again.'
          );
        }, complete : () => {
          analyzeSubscription.unsubscribe();
        },
      });
  }

  saveAttempt(): void {
    const question = this.selectedQuestion();
    const code = this.userCode();
    if (!question || !code.trim() || question.allowSavedAttempts === false) {
      return;
    }

    const questionId = this.getQuestionId(question);
    const attempt: SavedAttempt = {
      id: `${Date.now()}`,
      questionId,
      code,
      createdAt: new Date(),
    };

    const storageKey = this.getStorageKey(questionId);
    const updated = [attempt, ...this.getAttemptsFromStorage(storageKey)];

    localStorage.setItem(storageKey, JSON.stringify(updated));
    this.savedAttempts.set(updated);
    this.showToast('Attempt saved locally');
  }

  loadAttempt(attempt: SavedAttempt): void {
    this.userCode.set(attempt.code);
    this.aiResult.set(null);
    this.analyzeError.set(null);
    this.showToast('Saved attempt loaded into editor');
  }

  deleteAttempt(attemptId: string): void {
    const question = this.selectedQuestion();
    if (!question) return;

    const storageKey = this.getStorageKey(this.getQuestionId(question));
    const updated = this.savedAttempts().filter((a) => a.id !== attemptId);

    localStorage.setItem(storageKey, JSON.stringify(updated));
    this.savedAttempts.set(updated);
    this.showToast('Attempt removed');
  }

  applyBetterSolution(): void {
    const better = this.aiResult()?.betterSolution;
    if (!better) return;

    this.userCode.set(better);
    this.showToast('Better solution applied to editor');
  }

  copyBetterSolution(): void {
    const better = this.aiResult()?.betterSolution;
    if (!better || !navigator.clipboard) return;

    navigator.clipboard.writeText(better).then(() => {
      this.copiedSolution.set(true);
      setTimeout(() => this.copiedSolution.set(false), 1800);
    });
  }

  private loadSavedAttempts(questionId: string): void {
    const storageKey = this.getStorageKey(questionId);
    this.savedAttempts.set(this.getAttemptsFromStorage(storageKey));
  }

  private getQuestionId(question: InterviewQuestion): string {
    return question.id ?? question._id ?? question.title;
  }

  private getStorageKey(questionId: string): string {
    return `saved_attempts_${questionId}`;
  }

  private persistSelectedQuestion(question: InterviewQuestion): void {
    try {
      localStorage.setItem(SELECTED_QUESTION_KEY, JSON.stringify(question));
    } catch {
      // Ignore storage quota errors
    }
  }

  private readSelectedQuestionFromStorage(): InterviewQuestion | null {
    try {
      const raw = localStorage.getItem(SELECTED_QUESTION_KEY);
      return raw ? (JSON.parse(raw) as InterviewQuestion) : null;
    } catch {
      return null;
    }
  }

  private getAttemptsFromStorage(storageKey: string): SavedAttempt[] {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return [];

      return (JSON.parse(raw) as SavedAttempt[]).map((attempt, index) => ({
        ...attempt,
        id: attempt.id ?? `${attempt.questionId}-${index}`,
        createdAt: new Date(attempt.createdAt),
      }));
    } catch {
      return [];
    }
  }

  private showToast(message: string): void {
    this.statusMessage.set(message);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.statusMessage.set(null), 2400);
  }
}