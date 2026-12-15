import { useMemo, useState } from 'react';
import type {
  DomainPack,
  QuestionLog,
  SessionMode,
  UserStats,
} from '../../../orchestrator/CONTRACTS';
import {
  filterPoolByMode,
  formatLocalDate,
  getCurriculumStatus,
  getLast7DaysStatus,
  getReviewCountdown,
  getVisualStreak,
  selectCircularQuote,
} from '../../core/engine';
import { CurriculumModal } from './CurriculumModal';

export interface HomeViewProps {
  pack: DomainPack;
  stats: UserStats;
  logs: QuestionLog[];
  includeCalculations: boolean;
  isStartingSession: boolean;
  sessionError: string | null;
  onToggleIncludeCalculations: (nextValue: boolean) => void;
  onStartSession: (mode: SessionMode, includeCalculations: boolean) => void;
  onOpenPackManager: () => void;
}

function resolveBackgroundImageUrl(src: string, packId: string): string {
  if (
    src.startsWith('http://') ||
    src.startsWith('https://') ||
    src.startsWith('data:') ||
    src.startsWith('/')
  ) {
    return src;
  }
  const rawBase = import.meta.env.BASE_URL || '/';
  const baseUrl = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const normalizedSrc = src.startsWith('./') ? src.slice(2) : src;
  return `${baseUrl}packs/${encodeURIComponent(packId)}/${normalizedSrc}`;
}

export function HomeView({
  pack,
  stats,
  logs,
  includeCalculations,
  isStartingSession,
  sessionError,
  onToggleIncludeCalculations,
  onStartSession,
  onOpenPackManager,
}: HomeViewProps) {
  const [isCurriculumOpen, setIsCurriculumOpen] = useState(false);

  const todayLocal = formatLocalDate(new Date());

  const curriculumStatuses = useMemo(() => {
    if (!pack.config.curriculum || pack.config.curriculum.topics.length === 0) {
      return [];
    }
    const pool = filterPoolByMode(
      pack.questions,
      'daily',
      includeCalculations,
    );
    return getCurriculumStatus(pack, logs, pool);
  }, [pack, logs, includeCalculations]);

  const curriculumSummary = useMemo(() => {
    let completed = 0;
    let inProgress = 0;
    let locked = 0;
    for (const item of curriculumStatuses) {
      if (item.status === 'completed') completed += 1;
      else if (item.status === 'in_progress') inProgress += 1;
      else locked += 1;
    }
    return {
      completed,
      inProgress,
      locked,
      total: curriculumStatuses.length,
    };
  }, [curriculumStatuses]);

  const visualStreak = useMemo(
    () => getVisualStreak(stats, todayLocal),
    [stats, todayLocal],
  );

  const last7Days = useMemo(
    () => getLast7DaysStatus(stats, logs, todayLocal),
    [stats, logs, todayLocal],
  );

  const countdown = useMemo(
    () => getReviewCountdown(stats.sessionNumber, pack.config.reviewRules),
    [stats.sessionNumber, pack.config.reviewRules],
  );

  const homeQuote = useMemo(() => {
    if (!pack.config.homeAppearance.showMotivationalHeader) {
      return null;
    }
    const { quote } = selectCircularQuote(
      pack.quotes,
      'home',
      stats.homeQuoteIndex,
      '',
    );
    return quote.text.trim().length > 0 ? quote.text : null;
  }, [
    pack.config.homeAppearance.showMotivationalHeader,
    pack.quotes,
    stats.homeQuoteIndex,
  ]);

  const hasCalculationQuestions = useMemo(
    () => pack.questions.some((question) => question.requiresCalculation),
    [pack.questions],
  );

  const { microInterval, macroInterval } = pack.config.reviewRules;

  const primaryButtonLabel =
    countdown.nextSessionType === 'macro_review'
      ? `Revisão Geral (${macroInterval})`
      : countdown.nextSessionType === 'micro_review'
        ? `Iniciar Revisão (${microInterval})`
        : 'Iniciar Sessão';

  const bgImageSrc = pack.config.homeAppearance.backgroundImage
    ? resolveBackgroundImageUrl(
        pack.config.homeAppearance.backgroundImage,
        pack.config.packId,
      )
    : null;

  const homeBg = pack.config.homeAppearance.backgroundHex ?? '#f8fafc';
  const homeAccent = pack.config.homeAppearance.accentHex ?? '#0f172a';
  const homeBorder = pack.config.homeAppearance.surfaceBorderHex ?? '#e2e8f0';

  return (
    <div
      className="relative flex min-h-dvh flex-col text-slate-900 transition-colors duration-300"
      style={{ backgroundColor: homeBg }}
    >
      {bgImageSrc ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0"
            style={{
              backgroundImage: `url(${bgImageSrc})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              opacity: pack.config.homeAppearance.backgroundOpacity,
              mixBlendMode: pack.config.homeAppearance.backgroundBlendMode,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0"
            style={{
              background: `linear-gradient(to bottom, ${homeBg}e0, ${homeBg}bd, ${homeBg}f0)`,
            }}
          />
        </>
      ) : null}

      <div className="screen-enter relative z-10 mx-auto flex w-full max-w-[520px] flex-1 flex-col justify-between gap-6 px-4 pb-8 pt-5 pt-safe pb-safe sm:px-6">
        <header className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                Sessão #{stats.sessionNumber}
              </p>
              <h1 className="truncate text-2xl font-extrabold tracking-tight text-slate-900">
                {pack.config.title}
              </h1>
            </div>

            <button
              type="button"
              onClick={onOpenPackManager}
              aria-label="Gerenciar pacotes"
              title="Gerenciar pacotes"
              style={{ borderColor: homeBorder }}
              className="btn-tactile flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl border bg-white text-slate-700 shadow-xs hover:bg-slate-50"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.9}
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Zm0 9 8-4.5M12 12v9M12 12 4 7.5"
                />
              </svg>
            </button>
          </div>

          {homeQuote ? (
            <blockquote
              className="border-l-2 pl-3.5 text-sm font-medium leading-relaxed text-slate-700"
              style={{ borderLeftColor: homeAccent }}
            >
              {homeQuote}
            </blockquote>
          ) : null}
        </header>

        <section
          aria-label="Ofensiva e revisões"
          style={{ borderColor: homeBorder }}
          className="surface-card rounded-2xl border p-5"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                aria-hidden="true"
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${
                  visualStreak > 0
                    ? 'border-amber-200 bg-amber-50 text-amber-600'
                    : 'border-slate-200 bg-slate-50 text-slate-400'
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  className="h-6 w-6"
                >
                  <path d="M12.9 2.3a.75.75 0 0 0-1.2-.2C9.5 4.4 7 7.9 7 12.1a5 5 0 0 0 10 0c0-2.4-.9-4.5-2.1-6.2-.3-.5-1.1-.4-1.3.2-.2.7-.6 1.5-1.3 2 .4-1.8.8-3.8.6-5.8Z" />
                </svg>
              </div>
              <div>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono-tabular text-3xl font-bold leading-none tracking-tight text-slate-900">
                    {visualStreak}
                  </span>
                  <span className="text-sm font-semibold text-slate-600">
                    {visualStreak === 1 ? 'dia seguido' : 'dias seguidos'}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  Recorde:{' '}
                  <span className="font-mono-tabular font-semibold text-slate-700">
                    {stats.longestStreak}
                  </span>{' '}
                  {stats.longestStreak === 1 ? 'dia' : 'dias'}
                </p>
              </div>
            </div>
          </div>

          <div
            className="mt-5 grid grid-cols-7 gap-2"
            aria-label="Atividade dos últimos 7 dias"
          >
            {last7Days.map((day) => (
              <div
                key={day.dateLocal}
                className="flex flex-col items-center gap-1.5"
              >
                <span
                  className={`font-mono-tabular text-[11px] font-semibold ${
                    day.isToday ? 'text-slate-900' : 'text-slate-400'
                  }`}
                >
                  {day.weekdayShort}
                </span>
                <div
                  title={day.dateLocal}
                  aria-label={`${day.weekdayShort}: ${
                    day.completed ? 'concluído' : 'pendente'
                  }`}
                  style={
                    !day.completed && day.isToday
                      ? { borderColor: homeAccent }
                      : undefined
                  }
                  className={`flex h-9 w-full max-w-[40px] items-center justify-center rounded-lg border text-xs font-bold transition-colors ${
                    day.completed
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : day.isToday
                        ? 'border-2 bg-white text-slate-900'
                        : 'border-slate-200 bg-slate-50 text-slate-300'
                  }`}
                >
                  {day.completed ? (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.75}
                      className="h-4 w-4"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m5 13 4 4L19 7"
                      />
                    </svg>
                  ) : (
                    <span>·</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div
            className="mt-5 grid grid-cols-2 divide-x border-t pt-4"
            style={{ borderColor: homeBorder }}
          >
            <div className="pr-3">
              <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Revisão ({microInterval})
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                {countdown.sessionsUntilMicro === 0 ? (
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: homeAccent }}
                  />
                ) : null}
                <span>
                  {countdown.sessionsUntilMicro === 0
                    ? 'Nesta sessão'
                    : countdown.sessionsUntilMicro === 1
                      ? 'Em 1 sessão'
                      : `Em ${countdown.sessionsUntilMicro} sessões`}
                </span>
              </p>
            </div>
            <div className="pl-4" style={{ borderColor: homeBorder }}>
              <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Geral ({macroInterval})
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                {countdown.sessionsUntilMacro === 0 ? (
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: homeAccent }}
                  />
                ) : null}
                <span>
                  {countdown.sessionsUntilMacro === 0
                    ? 'Nesta sessão'
                    : countdown.sessionsUntilMacro === 1
                      ? 'Em 1 sessão'
                      : `Em ${countdown.sessionsUntilMacro} sessões`}
                </span>
              </p>
            </div>
          </div>

          {curriculumSummary.total > 0 ? (
            <div
              className="mt-4 border-t pt-4"
              style={{ borderColor: homeBorder }}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Trilha de Estudo
                </p>
                <div className="font-mono-tabular flex items-center gap-3 text-[11px] font-semibold text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-600" />
                    {curriculumSummary.completed}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    {curriculumSummary.inProgress}
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <span className="h-2 w-2 rounded-full bg-slate-200" />
                    {curriculumSummary.locked}
                  </span>
                </div>
              </div>

              <div
                className="mt-2.5 flex gap-1"
                aria-label={`${curriculumSummary.completed} de ${curriculumSummary.total} etapas concluídas e ${curriculumSummary.inProgress} em progresso`}
              >
                {curriculumStatuses.map((topic) => (
                  <span
                    key={topic.topicId}
                    title={`${topic.order}. ${topic.title}`}
                    className={`h-2 flex-1 rounded-full transition-colors ${
                      topic.status === 'completed'
                        ? 'bg-emerald-600'
                        : topic.status === 'in_progress'
                          ? 'bg-amber-400'
                          : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => setIsCurriculumOpen(true)}
                className="btn-tactile group mt-3.5 flex min-h-[48px] w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-slate-300 hover:bg-slate-100/80"
              >
                <span>
                  <span className="font-mono-tabular font-bold text-slate-900">
                    {curriculumSummary.completed}/{curriculumSummary.total}
                  </span>{' '}
                  concluídas ·{' '}
                  <span className="font-mono-tabular font-bold text-slate-900">
                    {curriculumSummary.inProgress}
                  </span>{' '}
                  em progresso
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                  <span>Ver trilha</span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M7.5 5 12.5 10 7.5 15"
                    />
                  </svg>
                </span>
              </button>
            </div>
          ) : null}
        </section>

        <section
          aria-label="Ações de estudo"
          className="flex w-full flex-col gap-3"
        >
          {sessionError ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
            >
              {sessionError}
            </div>
          ) : null}

          <button
            type="button"
            disabled={isStartingSession}
            onClick={() => onStartSession('daily', includeCalculations)}
            style={{ backgroundColor: homeAccent }}
            className="btn-tactile group flex min-h-[56px] w-full items-center justify-between rounded-xl px-5 py-3.5 text-base font-bold text-white shadow-sm hover:shadow-md disabled:opacity-60"
          >
            <span>
              {isStartingSession ? 'Preparando sessão...' : primaryButtonLabel}
            </span>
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

          {hasCalculationQuestions ? (
            <>
              <label
                style={{ borderColor: homeBorder }}
                className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl border bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
              >
                <span className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={includeCalculations}
                    disabled={isStartingSession}
                    onChange={(event) =>
                      onToggleIncludeCalculations(event.target.checked)
                    }
                    style={{ accentColor: homeAccent }}
                    className="h-5 w-5 shrink-0 cursor-pointer rounded"
                  />
                  <span>Incluir contas à mão</span>
                </span>
                <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {includeCalculations ? 'Ativo' : 'Off'}
                </span>
              </label>

              <button
                type="button"
                disabled={isStartingSession}
                onClick={() => onStartSession('calculation_only', true)}
                style={{ borderColor: homeAccent, color: homeAccent }}
                className="btn-tactile flex min-h-[52px] w-full items-center justify-center rounded-xl border-[1.5px] bg-white px-5 py-3 text-sm font-bold hover:bg-slate-50 disabled:opacity-60"
              >
                Apenas Contas à Mão
              </button>
            </>
          ) : null}
        </section>
      </div>

      <CurriculumModal
        isOpen={isCurriculumOpen}
        onClose={() => setIsCurriculumOpen(false)}
        pack={pack}
        statuses={curriculumStatuses}
        includeCalculations={includeCalculations}
      />
    </div>
  );
}
