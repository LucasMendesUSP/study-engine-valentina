import type { ProgressSlot, SlotStatus } from '../../../orchestrator/CONTRACTS';

export interface ProgressBarProps {
  slots: ProgressSlot[];
  activeQuestionId: string | null;
}

const SLOT_COLORS: Record<SlotStatus, string> = {
  unseen: '#cbd5e1',
  missed: '#dc2626',
  mastered: '#059669',
};

const SLOT_LABELS: Record<SlotStatus, string> = {
  unseen: 'não respondida',
  missed: 'errou, voltará na fila',
  mastered: 'acertou',
};

export function ProgressBar({ slots, activeQuestionId }: ProgressBarProps) {
  const masteredCount = slots.filter((s) => s.status === 'mastered').length;

  return (
    <div className="flex flex-1 items-center gap-3">
      <div
        role="group"
        aria-label={`Progresso da sessão: ${masteredCount} de ${slots.length} dominadas`}
        className="flex flex-1 items-center gap-1.5"
      >
        {slots.map((slot, index) => {
          const isActive =
            activeQuestionId !== null && slot.questionId === activeQuestionId;

          return (
            <div
              key={slot.questionId}
              aria-label={`Questão ${index + 1}: ${SLOT_LABELS[slot.status]}${
                isActive ? ' (atual)' : ''
              }`}
              aria-current={isActive ? 'step' : undefined}
              className={`min-w-[6px] flex-1 rounded-full transition-all duration-200 ${
                isActive ? 'h-3 ring-2 ring-slate-900 ring-offset-1' : 'h-2.5'
              }`}
              style={{
                backgroundColor: SLOT_COLORS[slot.status],
              }}
            />
          );
        })}
      </div>
      <span
        aria-hidden="true"
        className="font-mono-tabular shrink-0 text-xs font-semibold text-slate-600"
      >
        {masteredCount}/{slots.length}
      </span>
    </div>
  );
}
