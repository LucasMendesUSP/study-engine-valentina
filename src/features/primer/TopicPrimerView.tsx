import { useEffect, useMemo, useState } from 'react';
import type { TopicPrimer } from '../../../orchestrator/CONTRACTS';
import { MathText, VisualMediaRenderer } from '../../core/renderers';
import { useSubjectTheme } from '../../core/theme';

export interface TopicPrimerViewProps {
  primer: TopicPrimer;
  packId: string;
  onConfirm: () => void;
  confirmLabel?: string;
  mode?: 'intro' | 'review';
}

type PrimerBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'callout'; text: string }
  | { kind: 'list'; items: string[] };

interface PrimerPage {
  title: string | null;
  blocks: PrimerBlock[];
}

function parseBlocks(body: string): PrimerBlock[] {
  const rawBlocks = body
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter((b) => b.length > 0);

  const blocks: PrimerBlock[] = [];

  for (const raw of rawBlocks) {
    const lines = raw
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (lines.length === 0) {
      continue;
    }

    if (lines.every((line) => line.startsWith('> '))) {
      blocks.push({
        kind: 'callout',
        text: lines.map((line) => line.slice(2).trim()).join(' '),
      });
      continue;
    }

    if (lines.every((line) => line.startsWith('- '))) {
      blocks.push({
        kind: 'list',
        items: lines.map((line) => line.slice(2).trim()),
      });
      continue;
    }

    blocks.push({
      kind: 'paragraph',
      text: lines.join(' '),
    });
  }

  return blocks;
}

function parsePrimerPages(text: string): PrimerPage[] {
  const trimmed = text.trim();
  if (!/(?:^|\n)###\s+/.test(trimmed)) {
    return [
      {
        title: null,
        blocks: parseBlocks(trimmed),
      },
    ];
  }

  const sections = trimmed.split(/(?:^|\n)###\s+/).filter((s) => s.trim().length > 0);
  const pages: PrimerPage[] = [];

  for (const section of sections) {
    const newlineIdx = section.indexOf('\n');
    if (newlineIdx === -1) {
      pages.push({
        title: section.trim(),
        blocks: [],
      });
      continue;
    }

    const title = section.slice(0, newlineIdx).trim();
    const body = section.slice(newlineIdx + 1).trim();
    pages.push({
      title,
      blocks: parseBlocks(body),
    });
  }

  return pages.length > 0 ? pages : [{ title: null, blocks: parseBlocks(trimmed) }];
}

export function TopicPrimerView({
  primer,
  packId,
  onConfirm,
  confirmLabel = 'Começar exercícios',
  mode = 'intro',
}: TopicPrimerViewProps) {
  const subject = useSubjectTheme(primer.subjectId);
  const pages = useMemo(
    () => parsePrimerPages(primer.practicalIntuition),
    [primer.practicalIntuition],
  );
  const [pageIndex, setPageIndex] = useState(0);

  useEffect(() => {
    setPageIndex(0);
  }, [primer.topicId]);

  const isMultiPage = pages.length > 1;
  const safeIndex = Math.min(pageIndex, pages.length - 1);
  const currentPage = pages[safeIndex] ?? { title: null, blocks: [] };
  const isLastPage = safeIndex === pages.length - 1;

  const handleGoToPage = (nextIndex: number) => {
    setPageIndex(nextIndex);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div
      className="flex min-h-dvh flex-col text-slate-900 transition-colors duration-300"
      style={{ backgroundColor: subject.surfaceHex }}
    >
      <main className="screen-enter mx-auto flex w-full max-w-[520px] flex-1 flex-col px-4 pb-28 pt-5 pt-safe sm:px-6">
        <article
          className="surface-card flex flex-1 flex-col gap-5 rounded-2xl border p-5"
          style={{
            borderColor: subject.borderHex,
            color: subject.textOnSurfaceHex,
          }}
        >
          <header className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: subject.primaryHex }}
                >
                  {subject.name}
                </span>
                <span className="font-mono-tabular text-[11px] font-semibold uppercase tracking-wider opacity-75">
                  {isMultiPage
                    ? `Página ${safeIndex + 1} de ${pages.length}`
                    : 'Novo tópico'}
                </span>
              </div>

              {isMultiPage && mode === 'intro' ? (
                <button
                  type="button"
                  onClick={onConfirm}
                  className="min-h-[44px] rounded-xl px-3 py-1.5 text-xs font-bold opacity-80 transition hover:bg-slate-100 hover:opacity-100"
                >
                  Pular
                </button>
              ) : null}
            </div>

            <h1 className="text-xl font-extrabold leading-tight tracking-tight text-slate-900">
              {primer.title}
            </h1>

            {isMultiPage ? (
              <nav aria-label="Páginas da explicação" className="grid grid-flow-col gap-1.5 pt-1">
                {pages.map((page, idx) => {
                  const isActive = idx === safeIndex;
                  const isVisited = idx < safeIndex;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleGoToPage(idx)}
                      aria-label={page.title ?? `Página ${idx + 1}`}
                      aria-current={isActive ? 'step' : undefined}
                      className="flex min-h-[28px] items-center justify-center rounded-full px-1 py-2 transition"
                    >
                      <span
                        className="h-2 w-full rounded-full transition-all"
                        style={{
                          backgroundColor: isActive
                            ? subject.primaryHex
                            : isVisited
                              ? `${subject.primaryHex}66`
                              : subject.borderHex,
                        }}
                      />
                    </button>
                  );
                })}
              </nav>
            ) : null}
          </header>

          <section aria-label="Explicação do tópico" className="space-y-3.5 text-[15px] leading-relaxed text-slate-800">
            {currentPage.title ? (
              <h2
                className="text-lg font-extrabold leading-snug"
                style={{ color: subject.textOnSurfaceHex }}
              >
                {currentPage.title}
              </h2>
            ) : null}

            {currentPage.blocks.map((block, idx) => {
              if (block.kind === 'callout') {
                return (
                  <div
                    key={idx}
                    className="rounded-2xl border-l-4 px-4 py-3 text-sm leading-relaxed text-slate-900"
                    style={{
                      backgroundColor: subject.surfaceHex,
                      borderLeftColor: subject.primaryHex,
                    }}
                  >
                    <MathText text={block.text} enableBold />
                  </div>
                );
              }

              if (block.kind === 'list') {
                return (
                  <ul key={idx} className="space-y-2.5 pl-1">
                    {block.items.map((item, itemIdx) => (
                      <li key={itemIdx} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-900">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: subject.primaryHex }}
                        />
                        <div className="min-w-0 flex-1">
                          <MathText text={item} enableBold />
                        </div>
                      </li>
                    ))}
                  </ul>
                );
              }

              return (
                <p key={idx} className="text-[15px] leading-relaxed text-slate-800">
                  <MathText text={block.text} enableBold />
                </p>
              );
            })}
          </section>

          {isLastPage ? (
            <>
              <VisualMediaRenderer
                media={primer.visual}
                packId={packId}
                subject={subject}
              />

              <section aria-label="Âncoras rápidas" className="space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider opacity-80">
                  Pontos-chave
                </h2>
                <ul className="space-y-2">
                  {primer.keyAnchors.map((anchor, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-3 rounded-2xl border bg-white/85 px-3.5 py-3 text-sm leading-snug text-slate-900"
                      style={{ borderColor: subject.borderHex }}
                    >
                      <span
                        aria-hidden="true"
                        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: subject.primaryHex }}
                      >
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <MathText text={anchor} enableBold />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          ) : null}
        </article>
      </main>

      <div
        className="fixed inset-x-0 bottom-0 z-20 border-t bg-white/95 px-4 py-3 pb-safe backdrop-blur-md sm:px-6"
        style={{ borderColor: subject.borderHex }}
      >
        <div className="mx-auto flex w-full max-w-[520px] gap-2.5">
          {isMultiPage && safeIndex > 0 ? (
            <button
              type="button"
              onClick={() => handleGoToPage(safeIndex - 1)}
              className="btn-tactile flex min-h-[52px] items-center justify-center rounded-xl border-[1.5px] bg-white px-4 py-3 text-sm font-bold hover:bg-slate-50"
              style={{
                borderColor: subject.borderHex,
                color: subject.textOnSurfaceHex,
              }}
            >
              Anterior
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => {
              if (!isLastPage) {
                handleGoToPage(safeIndex + 1);
                return;
              }
              onConfirm();
            }}
            className="btn-tactile flex min-h-[52px] flex-1 items-center justify-center rounded-xl px-5 py-3 text-base font-bold text-white shadow-sm hover:shadow-md"
            style={{ backgroundColor: subject.primaryHex }}
          >
            {isLastPage ? confirmLabel : 'Próxima página'}
          </button>
        </div>
      </div>
    </div>
  );
}
