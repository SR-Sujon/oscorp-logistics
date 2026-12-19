import { GraduationCap, X } from 'lucide-react';
import { useEffect } from 'react';
import type { LogisticsLessonId } from '../data/logisticsTutorials';
import { LogisticsTutorialsPanel } from './LogisticsTutorialsPanel';

interface LogisticsTutorialsModalProps {
  open: boolean;
  initialLessonId?: LogisticsLessonId;
  onClose: () => void;
  onLaunchMission?: (missionId: number) => void;
  onLaunchPractice?: () => void;
}

export function LogisticsTutorialsModal({
  open,
  initialLessonId = 'receiving',
  onClose,
  onLaunchMission,
  onLaunchPractice,
}: LogisticsTutorialsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="logistics-tutorials-title"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
              <GraduationCap className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="logistics-tutorials-title"
                className="text-base font-semibold text-slate-900"
              >
                How a Warehouse Works · Visual Basics
              </h2>
              <p className="text-xs text-slate-500">
                7 animated step-by-step lessons in plain English—no logistics background needed
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close tutorials"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bg-slate-50/50 p-5">
          <LogisticsTutorialsPanel
            initialLessonId={initialLessonId}
            onLaunchMission={onLaunchMission}
            onLaunchPractice={onLaunchPractice}
          />
        </div>
      </div>
    </div>
  );
}
