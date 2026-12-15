import { useEffect, useMemo, useState } from 'react';
import type {
  DomainPack,
  Question,
  QuestionOption,
  SessionRuntimeState,
} from '../../../orchestrator/CONTRACTS';
import { MathText, VisualMediaRenderer } from '../../core/renderers';
import { useSubjectTheme } from '../../core/theme';
import { TopicPrimerView } from '../primer/TopicPrimerView';
import { FormulaBottomSheet } from './FormulaBottomSheet';
import { ProgressBar } from './ProgressBar';

export interface ExerciseViewProps {
  pack: DomainPack;
  runtime: SessionRuntimeState;
  question: Question;
  isSubmitting: boolean;
  onSelectOption: (optionId: string) => void;
  onAcknowledgeFeedback: () => void;
  onSetFormulaDrawerOpen: (isOpen: boolean) => void;
  onExitSession: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

export function ExerciseView({
  pack,
  runtime,
  question,
  isSubmitting,
  onSelectOption,
  onAcknowledgeFeedback,
  onSetFormulaDrawerOpen,
  onExitSession,
}: ExerciseViewProps) {
  const subject = useSubjectTheme(question.subjectId);
  const [isTheoryOpen, setIsTheoryOpen] = useState(false);

  useEffect(() => {
    setIsTheoryOpen(false);
  }, [question.id]);

  const topicPrimer = pack.primers[question.topicId];
  const topicFormulas = pack.formulas[question.topicId];
  const hasFormulas = (topicFormulas?.formulas.length ?? 0) > 0;
  const topicTitle =
    topicFormulas?.topicTitle ??
    topicPrimer?.title ??
    question.topicId;

  const orderedOptions = useMemo<QuestionOption[]>(() => {
    const byId = new Map(question.options.map((opt) => [opt.id, opt]));
    const resolved: QuestionOption[] = [];

    for (const optionId of runtime.displayedOptionIds) {
      const found = byId.get(optionId);
      if (found !== undefined) {
        resolved.push(found);
      }
    }

    if (resolved.length === 0) {
      return question.options;
    }

    return resolved;
  }, [question.options, runtime.displayedOptionIds]);

  const selectedOption = useMemo(
    () =>
      orderedOptions.find((opt) => opt.id === runtime.selectedOptionId) ?? null,
    [orderedOptions, runtime.selectedOptionId],
  );

  const isAnswering = runtime.state === 'answering';
  const isFeedbackCorrect = runtime.state === 'feedback_correct';
  const isFeedbackWrong = runtime.state === 'feedback_wrong';

  return (
    <div
      className="flex min-h-dvh flex-col text-slate-900 transition-colors duration-300"
      style={{ backgroundColor: subject.surfaceHex }}
    >
      <header
        className="sticky top-0 z-20 border-b px-4 py-2.5 pt-safe backdrop-blur-md transition-colors duration-300 sm:px-6"
        style={{
          backgroundColor: `${subject.surfaceHex}eb`,
          borderColor: subject.borderHex,
        }}
      >
        <div className="mx-auto flex w-full max-w-[520px] items-center gap-3">
          <button
            type="button"
            onClick={onExitSession}
            aria-label="Voltar à tela inicial"
            title="Voltar à tela inicial"
            className="btn-tactile flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs hover:bg-slate-50"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 18l-6-6 6-6"
              />
            </svg>
          </button>

          <ProgressBar
            slots={runtime.slots}
            activeQuestionId={question.id}
          />
        </div>
      </header>

      <main
        key={question.id}
        className="screen-enter mx-auto flex w-full max-w-[520px] flex-1 flex-col gap-4 px-4 pb-10 pt-5 pb-safe sm:px-6"
      >
        <article
          className="surface-card space-y-4 rounded-2xl border p-5"
          style={{ borderColor: subject.borderHex }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white"
              style={{ backgroundColor: subject.primaryHex }}
            >
              {subject.name}
            </span>
            <span
              aria-hidden="true"
              className="text-slate-300"
            >
              /
            </span>
            <h1 className="text-sm font-bold tracking-tight text-slate-800">
              {topicTitle}
            </h1>
          </div>

          <section
            aria-label="Enunciado da questão"
            className="text-[15.5px] leading-[1.65] text-slate-900 sm:text-base"
          >
            <MathText text={question.statement} />
          </section>

          <VisualMediaRenderer
            media={question.media}
            packId={pack.config.packId}
            subject={subject}
          />
        </article>

        <section aria-label="Alternativas" className="flex flex-col gap-2.5">
          {orderedOptions.map((option, index) => {
            const isSelected = runtime.selectedOptionId === option.id;
            const letter = OPTION_LETTERS[index] ?? String(index + 1);

            let buttonStyle =
              'border-slate-200/90 bg-white text-slate-900 shadow-2xs hover:border-slate-400 hover:bg-slate-50/70';
            let badgeStyle = 'border-slate-200 bg-slate-50 text-slate-700';

            if (!isAnswering && isSelected && isFeedbackCorrect) {
              buttonStyle =
                'border-emerald-600 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-600';
              badgeStyle = 'border-emerald-600 bg-emerald-600 text-white';
            } else if (!isAnswering && isSelected && isFeedbackWrong) {
              buttonStyle =
                'border-red-600 bg-red-50 text-red-950 ring-1 ring-red-600';
              badgeStyle = 'border-red-600 bg-red-600 text-white';
            } else if (!isAnswering) {
              buttonStyle = 'border-slate-200/70 bg-white/65 text-slate-500';
              badgeStyle = 'border-slate-200 bg-slate-50 text-slate-400';
            }

            return (
              <button
                key={option.id}
                type="button"
                disabled={!isAnswering || isSubmitting}
                onClick={() => onSelectOption(option.id)}
                className={`btn-tactile flex min-h-[56px] w-full items-start gap-3.5 rounded-xl border-[1.5px] px-4 py-3.5 text-left text-sm leading-snug ${buttonStyle}`}
              >
                <span
                  aria-hidden="true"
                  className={`font-mono-tabular mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${badgeStyle}`}
                >
                  {letter}
                </span>
                <span className="min-w-0 flex-1 pt-0.5 font-medium">
                  <MathText text={option.text} />
                </span>
              </button>
            );
          })}
        </section>

        {topicPrimer || hasFormulas ? (
          <div className={topicPrimer && hasFormulas ? 'grid grid-cols-2 gap-2.5' : 'flex'}>
            {topicPrimer ? (
              <button
                type="button"
                onClick={() => setIsTheoryOpen(true)}
                className="btn-tactile flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border bg-white/95 px-4 py-2.5 text-sm font-bold shadow-2xs hover:bg-white"
                style={{
                  borderColor: subject.borderHex,
                  color: subject.textOnSurfaceHex,
                }}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.9}
                  className="h-4.5 w-4.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                  />
                </svg>
                <span>Teoria</span>
              </button>
            ) : null}

            {hasFormulas ? (
              <button
                type="button"
                onClick={() => onSetFormulaDrawerOpen(true)}
                className="btn-tactile flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border bg-white/95 px-4 py-2.5 text-sm font-bold shadow-2xs hover:bg-white"
                style={{
                  borderColor: subject.borderHex,
                  color: subject.textOnSurfaceHex,
                }}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.9}
                  className="h-4.5 w-4.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 7h16M7 12h10M9 17h6"
                  />
                </svg>
                <span>Equações</span>
              </button>
            ) : null}
          </div>
        ) : null}

        {isFeedbackCorrect ? (
          <section
            aria-label="Explicação da resposta correta"
            className="screen-enter surface-card mt-1 space-y-4 rounded-2xl border border-l-4 p-5"
            style={{
              borderColor: subject.borderHex,
              borderLeftColor: '#059669',
              color: subject.textOnSurfaceHex,
            }}
          >
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  className="h-4 w-4"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m5 13 4 4L19 7"
                  />
                </svg>
              </span>
              <h2 className="text-base font-extrabold tracking-tight text-emerald-950">
                Resposta correta
              </h2>
            </div>

            <div className="text-sm leading-relaxed text-slate-800">
              <MathText text={question.correctExplanation.summary} />
            </div>

            <VisualMediaRenderer
              media={question.correctExplanation.visual}
              packId={pack.config.packId}
              subject={subject}
            />

            {question.correctExplanation.referenceNote ? (
              <p className="rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-slate-600">
                {question.correctExplanation.referenceNote}
              </p>
            ) : null}

            <button
              type="button"
              onClick={onAcknowledgeFeedback}
              className="btn-tactile group flex min-h-[54px] w-full items-center justify-between rounded-xl px-5 py-3 text-base font-bold text-white shadow-sm hover:shadow-md"
              style={{ backgroundColor: subject.primaryHex }}
            >
              <span>Próximo exercício</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                className="h-5 w-5 transition-transform duration-150 group-hover:translate-x-0.5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4.5 10h11m-4.5-4.5L15.5 10l-4.5 4.5"
                />
              </svg>
            </button>
          </section>
        ) : null}

        {isFeedbackWrong && selectedOption ? (
          <section
            aria-label="Explicação do erro"
            className="screen-enter mt-1 space-y-4 rounded-2xl border border-red-200 border-l-4 border-l-red-600 bg-red-50/90 p-5 text-red-950 shadow-xs"
          >
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-600 text-white">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  className="h-4 w-4"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18 18 6M6 6l12 12"
                  />
                </svg>
              </span>
              <h2 className="text-base font-extrabold tracking-tight text-red-950">
                Ainda não é essa
              </h2>
            </div>

            {selectedOption.wrongExplanation ? (
              <div className="text-sm leading-relaxed text-slate-900">
                <MathText text={selectedOption.wrongExplanation} />
              </div>
            ) : null}

            <button
              type="button"
              onClick={onAcknowledgeFeedback}
              className="btn-tactile group flex min-h-[54px] w-full items-center justify-between rounded-xl bg-slate-900 px-5 py-3 text-base font-bold text-white shadow-sm hover:bg-slate-800"
            >
              <span>Entendi, seguir na fila</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                className="h-5 w-5 transition-transform duration-150 group-hover:translate-x-0.5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4.5 10h11m-4.5-4.5L15.5 10l-4.5 4.5"
                />
              </svg>
            </button>
          </section>
        ) : null}
      </main>

      <FormulaBottomSheet
        isOpen={runtime.isFormulaDrawerOpen}
        topicFormulas={topicFormulas}
        subject={subject}
        onClose={() => onSetFormulaDrawerOpen(false)}
      />

      {isTheoryOpen && topicPrimer ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Teoria: ${topicPrimer.title}`}
          className="fixed inset-0 z-40 overflow-y-auto"
        >
          <TopicPrimerView
            primer={topicPrimer}
            packId={pack.config.packId}
            onConfirm={() => setIsTheoryOpen(false)}
            confirmLabel="Voltar ao exercício"
            mode="review"
          />
        </div>
      ) : null}
    </div>
  );
}
