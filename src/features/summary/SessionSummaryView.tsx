import { useMemo } from 'react';
import type {
  DomainPack,
  Quote,
  SessionMode,
  UserStats,
} from '../../../orchestrator/CONTRACTS';
import { resolveSessionType } from '../../core/engine';

export interface SessionSummaryViewProps {
  pack: DomainPack;
  stats: UserStats;
  mode: SessionMode;
  includeCalculations: boolean;
  completedQuote: Quote | null;
  isStartingSession: boolean;
  onStartAnother: (mode: SessionMode, includeCalculations: boolean) => void;
  onReturnHome: () => void;
}

export function SessionSummaryView({
  pack,
  stats,
  mode,
  includeCalculations,
  completedQuote,
  isStartingSession,
  onStartAnother,
  onReturnHome,
}: SessionSummaryViewProps) {
  const nextSessionType = useMemo(
    () => resolveSessionType(stats.sessionNumber, pack.config.reviewRules, mode),
    [stats.sessionNumber, pack.config.reviewRules, mode],
  );

  const primaryLabel =
    mode === 'daily' &&
    (nextSessionType === 'micro_review' || nextSessionType === 'macro_review')
      ? 'Iniciar Revisão'
      : 'Mais uma bateria';

  const quoteText =
    completedQuote?.text ?? pack.config.homeAppearance.fallbackEndQuote;

  const homeBg = pack.config.homeAppearance.backgroundHex ?? '#f8fafc';
  const homeAccent = pack.config.homeAppearance.accentHex ?? '#0f172a';
  const homeBorder = pack.config.homeAppearance.surfaceBorderHex ?? '#e2e8f0';

  return (
    <div
      className="flex min-h-dvh flex-col text-slate-900 transition-colors duration-300"
      style={{ backgroundColor: homeBg }}
    >
      <main className="screen-enter mx-auto flex w-full max-w-[520px] flex-1 flex-col justify-between gap-8 px-4 pb-8 pt-10 pt-safe pb-safe sm:px-6">
        <div className="my-auto flex w-full flex-col gap-6">
          <section
            aria-label="Resumo da sessão concluída"
            style={{ borderColor: homeBorder }}
            className="surface-card rounded-2xl border p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  Sessão #{stats.sessionNumber} concluída
                </p>
                <p className="truncate text-xs font-semibold text-slate-600">
                  {pack.config.title}
                </p>
              </div>
              <div
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  className="h-6 w-6"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m5 13 4 4L19 7"
                  />
                </svg>
              </div>
            </div>

            <h1 className="mt-6 text-5xl font-extrabold leading-none tracking-tight text-slate-900">
              FIM
            </h1>

            <blockquote
              className="mt-5 border-l-2 pl-4 text-sm font-medium leading-relaxed text-slate-700 sm:text-[15px]"
              style={{ borderLeftColor: homeAccent }}
            >
              {quoteText}
            </blockquote>

            <div
              className="mt-6 grid grid-cols-2 divide-x border-t pt-4"
              style={{ borderColor: homeBorder }}
            >
              <div className="pr-3">
                <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Sequência atual
                </p>
                <p className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-mono-tabular text-2xl font-bold text-slate-900">
                    {stats.currentStreak}
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    {stats.currentStreak === 1 ? 'dia' : 'dias'}
                  </span>
                </p>
              </div>
              <div className="pl-4" style={{ borderColor: homeBorder }}>
                <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Recorde
                </p>
                <p className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-mono-tabular text-2xl font-bold text-slate-900">
                    {stats.longestStreak}
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    {stats.longestStreak === 1 ? 'dia' : 'dias'}
                  </span>
                </p>
              </div>
            </div>
          </section>
        </div>

        <div className="flex w-full flex-col gap-3">
          <button
            type="button"
            disabled={isStartingSession}
            onClick={() => onStartAnother(mode, includeCalculations)}
            style={{ backgroundColor: homeAccent }}
            className="btn-tactile group flex min-h-[56px] w-full items-center justify-between rounded-xl px-5 py-3.5 text-base font-bold text-white shadow-sm hover:shadow-md disabled:opacity-60"
          >
            <span>{isStartingSession ? 'Preparando...' : primaryLabel}</span>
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

          <button
            type="button"
            disabled={isStartingSession}
            onClick={onReturnHome}
            style={{ borderColor: homeBorder }}
            className="btn-tactile flex min-h-[52px] w-full items-center justify-center rounded-xl border bg-white px-5 py-3.5 text-base font-bold text-slate-900 shadow-2xs hover:bg-slate-50 disabled:opacity-60"
          >
            Tela inicial
          </button>
        </div>
      </main>
    </div>
  );
}
