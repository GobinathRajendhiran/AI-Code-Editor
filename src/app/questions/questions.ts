import { Component, computed, inject, signal, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Http } from '../services/http/http';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type DifficultyTab = 'All' | Difficulty;
export type ViewMode = 'cards' | 'table';
export type SortOption =
  | 'title-asc'
  | 'title-desc'
  | 'topic-asc'
  | 'score-desc'
  | 'score-asc'
  | 'language-asc'
  | 'newest'
  | 'oldest';

export interface InterviewQuestion {
  id?: string;
  _id?: string;
  title: string;
  topic: string;
  difficulty: Difficulty;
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
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface DifficultyGroup {
  difficulty: Difficulty;
  label: string;
  subtitle: string;
  totalCount: number;
  visibleQuestions: InterviewQuestion[];
  remainingCount: number;
}

const LOAD_MORE_STEP = 100;

@Component({
  selector: 'app-questions',
  imports: [FormsModule],
  templateUrl: './questions.html',
  styleUrl: './questions.scss',
})
export class Questions implements OnInit {

  constructor(private httpService: Http) {}

  private readonly router = inject(Router);

  // Signal-backed getter/setter so assigning `this.questionListFromDB = res`
  // from your HTTP subscribe automatically triggers reactive UI updates.
  private readonly questionsSignal = signal<InterviewQuestion[]>([]);

  get questionListFromDB(): InterviewQuestion[] {
    return this.questionsSignal();
  }

  set questionListFromDB(value: InterviewQuestion[]) {
    this.questionsSignal.set(Array.isArray(value) ? value : []);
    this.resetVisibleCounts();
  }

  // UI state signals
  readonly searchQuery = signal('');
  readonly sortBy = signal<SortOption>('title-asc');
  readonly activeTab = signal<DifficultyTab>('All');
  readonly viewMode = signal<ViewMode>('cards');
  readonly visibleLimits = signal<Record<Difficulty, number>>({
    Easy: LOAD_MORE_STEP,
    Medium: LOAD_MORE_STEP,
    Hard: LOAD_MORE_STEP,
  });

  readonly difficultyOrder: Difficulty[] = ['Easy', 'Medium', 'Hard'];

  readonly sortOptions: { value: SortOption; label: string }[] = [
    { value: 'title-asc', label: 'Title (A → Z)' },
    { value: 'title-desc', label: 'Title (Z → A)' },
    { value: 'topic-asc', label: 'Topic (A → Z)' },
    { value: 'language-asc', label: 'Language (A → Z)' },
    { value: 'score-desc', label: 'Points (High → Low)' },
    { value: 'score-asc', label: 'Points (Low → High)' },
    { value: 'newest', label: 'Newest First' },
    { value: 'oldest', label: 'Oldest First' },
  ];

  // Only expose selectable, non-archived questions
  readonly selectableQuestions = computed(() =>
    this.questionsSignal().filter(
      (q) => q.showInProblemSelector !== false && q.status !== 'Archived'
    )
  );

  // Search + Sort applied before difficulty grouping
  readonly processedQuestions = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const sort = this.sortBy();

    let list = this.selectableQuestions();

    if (query) {
      list = list.filter((q) => {
        const inTitle = q.title?.toLowerCase().includes(query);
        const inTopic = q.topic?.toLowerCase().includes(query);
        const inBrief = q.brief?.toLowerCase().includes(query);
        const inLanguage = q.language?.toLowerCase().includes(query);
        const inId = q.id?.toLowerCase().includes(query);
        const inTags = q.tags?.some((tag) => tag.toLowerCase().includes(query));
        return inTitle || inTopic || inBrief || inLanguage || inId || inTags;
      });
    }

    return [...list].sort((a, b) => this.compareQuestions(a, b, sort));
  });

  // Counts per difficulty (reflecting active search)
  readonly counts = computed(() => {
    const list = this.processedQuestions();
    const easy = list.filter((q) => q.difficulty === 'Easy').length;
    const medium = list.filter((q) => q.difficulty === 'Medium').length;
    const hard = list.filter((q) => q.difficulty === 'Hard').length;
    return {
      All: list.length,
      Easy: easy,
      Medium: medium,
      Hard: hard,
    };
  });

  // Segregated groups in Easy -> Medium -> Hard order with per-group 100 Load More
  readonly groupedSections = computed<DifficultyGroup[]>(() => {
    const list = this.processedQuestions();
    const tab = this.activeTab();
    const limits = this.visibleLimits();

    const meta: Record<Difficulty, { label: string; subtitle: string }> = {
      Easy: {
        label: 'Easy',
        subtitle: 'Core fundamentals, syntax fluency, and warm-up problems',
      },
      Medium: {
        label: 'Medium',
        subtitle: 'Real interview rounds, async patterns, and algorithmic depth',
      },
      Hard: {
        label: 'Hard',
        subtitle: 'System-level JavaScript, architecture, and senior challenges',
      },
    };

    const activeDifficulties: Difficulty[] =
      tab === 'All' ? this.difficultyOrder : [tab];

    return activeDifficulties
      .map((difficulty) => {
        const items = list.filter((q) => q.difficulty === difficulty);
        const limit = limits[difficulty];
        const visibleQuestions = items.slice(0, limit);
        const remainingCount = Math.max(0, items.length - visibleQuestions.length);

        return {
          difficulty,
          label: meta[difficulty].label,
          subtitle: meta[difficulty].subtitle,
          totalCount: items.length,
          visibleQuestions,
          remainingCount,
        };
      })
      .filter((group) => group.totalCount > 0 || tab !== 'All');
  });

  ngOnInit(): void {
    console.log('ONINIT')
    let questionSubscription = this.httpService.getQuestionsFromDB().subscribe({
      next : (q: any) => {
        console.log('question list : ', q)
        this.questionListFromDB = q;
      }, error : (err: any) => {
        console.log('error',  err)
      }, complete : () => {
        questionSubscription.unsubscribe();
      }
    })
  }

  onSearchChange(value: string): void {
    this.searchQuery.set(value);
    this.resetVisibleCounts();
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.resetVisibleCounts();
  }

  onSortChange(value: SortOption): void {
    this.sortBy.set(value);
  }

  selectTab(tab: DifficultyTab): void {
    this.activeTab.set(tab);
  }

  setViewMode(mode: ViewMode): void {
    this.viewMode.set(mode);
  }

  loadMore(difficulty: Difficulty): void {
    this.visibleLimits.update((current) => ({
      ...current,
      [difficulty]: current[difficulty] + LOAD_MORE_STEP,
    }));
  }

  getNextLoadCount(remaining: number): number {
    return Math.min(LOAD_MORE_STEP, remaining);
  }

  openEditor(question: InterviewQuestion): void {
    const questionId = question.id ?? question._id;
    localStorage.setItem('selectedQuestion', JSON.stringify(question));
    this.router.navigate(['/editor'], {
      queryParams: questionId ? { id: questionId } : undefined,
      state: { question },
    });
  }

  trackQuestion(index: number, q: InterviewQuestion): string {
    return q.id ?? q._id ?? `${q.title}-${index}`;
  }

  private resetVisibleCounts(): void {
    this.visibleLimits.set({
      Easy: LOAD_MORE_STEP,
      Medium: LOAD_MORE_STEP,
      Hard: LOAD_MORE_STEP,
    });
  }

  private compareQuestions(
    a: InterviewQuestion,
    b: InterviewQuestion,
    sort: SortOption
  ): number {
    switch (sort) {
      case 'title-asc':
        return a.title.localeCompare(b.title);
      case 'title-desc':
        return b.title.localeCompare(a.title);
      case 'topic-asc':
        return a.topic.localeCompare(b.topic) || a.title.localeCompare(b.title);
      case 'language-asc':
        return (
          a.language.localeCompare(b.language) || a.title.localeCompare(b.title)
        );
      case 'score-desc':
        return (b.score ?? 0) - (a.score ?? 0) || a.title.localeCompare(b.title);
      case 'score-asc':
        return (a.score ?? 0) - (b.score ?? 0) || a.title.localeCompare(b.title);
      case 'newest':
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      case 'oldest':
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      default:
        return 0;
    }
  }
}