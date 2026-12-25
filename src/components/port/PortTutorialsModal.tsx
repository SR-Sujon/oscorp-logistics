import { GraduationCap, X } from 'lucide-react';
import { useEffect } from 'react';
import type { PortLessonId } from '../../data/portTutorials';
import { PortTutorialsPanel } from './PortTutorialsPanel';

interface PortTutorialsModalProps {
  open: boolean;
  initialLessonId?: PortLessonId;
  onClose: () => void;
  onLaunchMission?: (missionId: number) => void;
  onLaunchSandbox?: () => void;
}

export function PortTutorialsModal({
  open,
  initialLessonId = 'berthing',
  onClose,
  onLaunchMission,
  onLaunchSandbox,
}: PortTutorialsModalProps) {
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="port-tutorials-title"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-600 text-white">
              <GraduationCap className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="port-tutorials-title"
                className="text-base font-semibold text-slate-900"
              >
                How a Container Port Works · Visual Basics
              </h2>
              <p className="text-xs text-slate-500">
                7 animated step-by-step lessons in plain English—no logistics
                background needed
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close port tutorials"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bg-slate-50/50 p-5">
          <PortTutorialsPanel
            initialLessonId={initialLessonId}
            onLaunchMission={
              onLaunchMission
                ? (missionId) => {
                    onClose();
                    onLaunchMission(missionId);
                  }
                : undefined
            }
            onLaunchSandbox={
              onLaunchSandbox
                ? () => {
                    onClose();
                    onLaunchSandbox();
                  }
                : undefined
            }
          />
        </div>
      </div>
    </div>
  );
}
