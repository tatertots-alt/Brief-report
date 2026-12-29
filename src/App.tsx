/**
 * Root app component for BriefReady.
 *
 * What goes in: Nothing (manages Landing, Checking, and Results views plus localStorage draft save).
 * What comes out: Deep indigo-to-teal gradient header, calm light workspace, and instant Clear/Messy examples.
 * Why it exists: Connects the UI to POST /api/analyse (both SSE streaming locally and JSON on Vercel).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, HelpCircle } from 'lucide-react';
import {
  CLEAR_EXAMPLE_REQUEST,
  MAX_REQUEST_CHARS,
  MESSY_EXAMPLE_REQUEST,
  PIPELINE_STEPS,
  type AnalysisResult,
  type ClientQuestion,
  type DeliverableChecklistItem,
  type EditableBrief,
  type PipelineProgressEvent,
  type PipelineStepId,
} from '../shared/types';
import { GuideLight, type GuideStep } from './components/GuideLight';
import { HowItWorksModal } from './components/HowItWorksModal';
import { LandingScreen } from './components/LandingScreen';
import { PipelineProgress, type StepStateMap } from './components/PipelineProgress';
import { ResultsScreen, type ResultsTab } from './components/ResultsScreen';

type AppView = 'landing' | 'analysing' | 'results';

const DRAFT_STORAGE_KEY = 'briefready_draft_v3';

interface SavedDraft {
  requestText: string;
  result: AnalysisResult | null;
  brief: EditableBrief | null;
  checklist: DeliverableChecklistItem[];
  questions: ClientQuestion[];
}

function createInitialStepStates(): StepStateMap {
  const initial = {} as StepStateMap;
  for (const step of PIPELINE_STEPS) {
    initial[step.id] = { status: 'pending' };
  }
  return initial;
}

function loadSavedDraft(): SavedDraft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedDraft>;
    if (!parsed || typeof parsed.requestText !== 'string') return null;

    const validResult =
      parsed.result &&
      Array.isArray(parsed.result.items) &&
      parsed.result.brief &&
      parsed.result.summary
        ? parsed.result
        : null;

    return {
      requestText: parsed.requestText,
      result: validResult,
      brief: validResult ? (parsed.brief ?? validResult.brief) : null,
      checklist: validResult
        ? Array.isArray(parsed.checklist)
          ? parsed.checklist
          : validResult.deliverablesChecklist
        : [],
      questions: validResult
        ? Array.isArray(parsed.questions)
          ? parsed.questions
          : validResult.questions
        : [],
    };
  } catch {
    return null;
  }
}

export default function App() {
  const initialDraft = useRef<SavedDraft | null>(null);
  if (initialDraft.current === null && typeof window !== 'undefined') {
    initialDraft.current = loadSavedDraft();
  }

  const [view, setView] = useState<AppView>(
    initialDraft.current?.result ? 'results' : 'landing'
  );
  const [requestText, setRequestText] = useState(
    initialDraft.current?.requestText ?? ''
  );
  const [result, setResult] = useState<AnalysisResult | null>(
    initialDraft.current?.result ?? null
  );
  const [brief, setBrief] = useState<EditableBrief | null>(
    initialDraft.current?.brief ?? initialDraft.current?.result?.brief ?? null
  );
  const [checklist, setChecklist] = useState<DeliverableChecklistItem[]>(
    initialDraft.current?.checklist ??
      initialDraft.current?.result?.deliverablesChecklist ??
      []
  );
  const [questions, setQuestions] = useState<ClientQuestion[]>(
    initialDraft.current?.questions ??
      initialDraft.current?.result?.questions ??
      []
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [stepStates, setStepStates] = useState<StepStateMap>(createInitialStepStates);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<ResultsTab>('results');
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [hasReadGuide, setHasReadGuide] = useState(() => {
    try {
      return window.localStorage.getItem('briefready_read_guide_v1') === 'true';
    } catch {
      return false;
    }
  });

  const handleOpenHowItWorks = () => {
    setIsHowItWorksOpen(true);
    setHasReadGuide(true);
    try {
      window.localStorage.setItem('briefready_read_guide_v1', 'true');
    } catch {
      // Ignore storage quota errors silently.
    }
  };

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      if (!requestText && !result) {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
        return;
      }
      const payload: SavedDraft = {
        requestText,
        result,
        brief,
        checklist,
        questions,
      };
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors silently.
    }
  }, [requestText, result, brief, checklist, questions]);

  const applyNewResult = (nextResult: AnalysisResult) => {
    setResult(nextResult);
    setBrief(nextResult.brief);
    setChecklist(nextResult.deliverablesChecklist);
    setQuestions(nextResult.questions);
    setActiveTab('results');
    setView('results');
  };

  const handleClearAll = () => {
    abortControllerRef.current?.abort();
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore.
    }
    setRequestText('');
    setResult(null);
    setBrief(null);
    setChecklist([]);
    setQuestions([]);
    setErrorMessage(null);
    setIsSubmitting(false);
    setActiveTab('results');
    setStepStates(createInitialStepStates());
    setView('landing');
  };

  const handleCancelAnalysis = () => {
    abortControllerRef.current?.abort();
    setIsSubmitting(false);
    setView('landing');
  };

  const handleAnalyse = async (overrideText?: string) => {
    const textToCheck = typeof overrideText === 'string' ? overrideText : requestText;
    const trimmed = textToCheck.trim();

    if (!trimmed) {
      setErrorMessage('Please paste a client request first, or try an example above.');
      return;
    }

    if (trimmed.length < 5) {
      setErrorMessage('Please enter at least a short sentence so BriefReady can check it.');
      return;
    }

    if (textToCheck.length > MAX_REQUEST_CHARS) {
      setErrorMessage(
        `That request is too long (${textToCheck.length.toLocaleString()} characters). Please keep it under ${MAX_REQUEST_CHARS.toLocaleString()} characters.`
      );
      return;
    }

    setErrorMessage(null);
    setStepStates(createInitialStepStates());
    setView('analysing');
    setIsSubmitting(true);

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch('/api/analyse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToCheck }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let serverError = 'Could not check your request. Please try again.';
        try {
          const payload = (await response.json()) as { error?: string };
          if (payload?.error) serverError = payload.error;
        } catch {
          // Keep friendly default.
        }
        setErrorMessage(serverError);
        setView('landing');
        return;
      }

      const contentType = response.headers.get('content-type') || '';

      if (contentType.includes('application/json')) {
        const jsonResult = (await response.json()) as AnalysisResult;
        applyNewResult(jsonResult);
        return;
      }

      if (!response.body) {
        setErrorMessage('Could not read the analysis response. Please try again.');
        setView('landing');
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let receivedResult = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const rawEvents = buffer.split('\n\n');
        buffer = rawEvents.pop() ?? '';

        for (const chunk of rawEvents) {
          const dataLine = chunk.split('\n').find((line) => line.startsWith('data: '));
          if (!dataLine) continue;

          let event: PipelineProgressEvent;
          try {
            event = JSON.parse(dataLine.slice(6).trim()) as PipelineProgressEvent;
          } catch {
            continue;
          }

          if (event.type === 'step' && event.step && event.status) {
            const stepId: PipelineStepId = event.step;
            setStepStates((prev) => ({
              ...prev,
              [stepId]: { status: event.status!, summary: event.summary },
            }));
          } else if (event.type === 'result' && event.result) {
            receivedResult = true;
            applyNewResult(event.result);
          } else if (event.type === 'error') {
            setErrorMessage(
              event.message ?? 'Something went wrong while checking your request.'
            );
            setView('landing');
            return;
          }
        }
      }

      if (!receivedResult && !controller.signal.aborted) {
        setErrorMessage('The check stopped before finishing. Please try again.');
        setView('landing');
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setErrorMessage(
        'Could not reach the BriefReady server. Please check your connection and try again.'
      );
      setView('landing');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRunClearExample = () => {
    setRequestText(CLEAR_EXAMPLE_REQUEST);
    void handleAnalyse(CLEAR_EXAMPLE_REQUEST);
  };

  const handleRunMessyExample = () => {
    setRequestText(MESSY_EXAMPLE_REQUEST);
    void handleAnalyse(MESSY_EXAMPLE_REQUEST);
  };

  const guideSteps = useMemo<GuideStep[]>(() => {
    if (view === 'results') {
      return [
        {
          id: 'r-summary',
          target: 'summary-card',
          title: 'Quick overview',
          description:
            'See at a glance how many points are Confirmed, Unclear, or Missing. Your edits save automatically in this browser.',
        },
        {
          id: 'r-tabs',
          target: 'result-tabs',
          title: 'Browse in 3 tabs',
          description:
            'Switch smoothly between Results, Draft brief, and Questions whenever you like.',
        },
        {
          id: 'r-results',
          target: 'results-panel',
          title: 'Check every quote',
          description:
            'Every point shows its label, a short reason, and the exact quote when present. Click a card to highlight it in the original text.',
          onEnter: () => setActiveTab('results'),
        },
        {
          id: 'r-brief',
          target: 'brief-panel',
          title: 'Edit and copy your brief',
          description:
            'Only confirmed points fill the brief. Anything else says “To be confirmed”. Edit any box and click Copy brief.',
          onEnter: () => setActiveTab('brief'),
        },
        {
          id: 'r-questions',
          target: 'questions-panel',
          title: 'Questions or Ready to start',
          description:
            'When details are unclear or missing, copy up to 5 clear questions to send your client. When everything is clear, you will see “Ready to start”.',
          onEnter: () => setActiveTab('questions'),
        },
      ];
    }

    return [
      {
        id: 'l-examples',
        target: 'examples',
        title: 'Try an instant example',
        description:
          'Click Clear request to see a ready-to-start message, or Messy request to see unclear and missing points right away.',
      },
      {
        id: 'l-input',
        target: 'input-box',
        title: 'Or paste your own message',
        description:
          'Paste a client email, chat, or note here (up to 5,000 characters). Remove private details like passwords first.',
      },
      {
        id: 'l-button',
        target: 'check-button',
        title: 'Check your brief',
        description:
          'Click Check brief to separate confirmed facts from unclear wording and missing decisions.',
      },
    ];
  }, [view]);

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f7fb] text-slate-900">
      {/* Soft deep indigo to teal gradient header */}
      <header className="header-gradient sticky top-0 z-30 shadow-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
          <button
            type="button"
            onClick={() => {
              setIsGuideOpen(false);
              setView('landing');
            }}
            className="font-display shrink-0 whitespace-nowrap rounded-lg px-1 text-xl font-bold tracking-tight text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
          >
            BriefReady
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleOpenHowItWorks}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-semibold text-white/90 transition-colors hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:px-3"
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">How it works</span>
              <span className="sm:hidden">Guide</span>
            </button>

            {view !== 'analysing' && (
              <button
                type="button"
                onClick={() => setIsGuideOpen(true)}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:px-3"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Guide me</span>
                <span className="sm:hidden">Tour</span>
              </button>
            )}

            {view === 'results' && (
              <button
                type="button"
                onClick={() => {
                  setIsGuideOpen(false);
                  setView('landing');
                }}
                className="inline-flex min-h-[36px] shrink-0 items-center justify-center whitespace-nowrap rounded-xl border border-white/30 bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:px-3.5"
              >
                Check another
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {view === 'landing' && (
          <LandingScreen
            requestText={requestText}
            onChangeText={(val) => {
              setRequestText(val);
              if (errorMessage) setErrorMessage(null);
            }}
            onAnalyse={() => void handleAnalyse()}
            onRunClearExample={handleRunClearExample}
            onRunMessyExample={handleRunMessyExample}
            onClear={handleClearAll}
            onOpenHowItWorks={handleOpenHowItWorks}
            hasReadGuide={hasReadGuide}
            hasSavedDraft={Boolean(result)}
            errorMessage={errorMessage}
            isSubmitting={isSubmitting}
          />
        )}

        {view === 'analysing' && (
          <PipelineProgress
            stepStates={stepStates}
            errorMessage={errorMessage}
            onCancel={handleCancelAnalysis}
          />
        )}

        {view === 'results' && result && brief && (
          <ResultsScreen
            result={result}
            brief={brief}
            onChangeBrief={setBrief}
            checklist={checklist}
            onChangeChecklist={setChecklist}
            questions={questions}
            onChangeQuestions={setQuestions}
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            onRetry={() => void handleAnalyse()}
            onNewRequest={() => {
              setIsGuideOpen(false);
              setView('landing');
            }}
            onClearAll={handleClearAll}
          />
        )}
      </main>

      <HowItWorksModal
        isOpen={isHowItWorksOpen}
        onClose={() => setIsHowItWorksOpen(false)}
        onStartTour={() => setIsGuideOpen(true)}
      />

      <GuideLight
        steps={guideSteps}
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />

      <footer className="border-t border-slate-200/80 py-5 text-center text-xs text-slate-500">
        BriefReady · Built by Tahir Pathan (Larpers) · Drafts stay in your browser only.
      </footer>
    </div>
  );
}
