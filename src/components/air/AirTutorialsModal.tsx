import { X } from 'lucide-react';
import type { AirLessonId } from '../../data/airTutorials';
import { AirTutorialsPanel } from './AirTutorialsPanel';

interface AirTutorialsModalProps {
  open: boolean;
  initialLessonId?: AirLessonId;
  onClose: () => void;
}

export function AirTutorialsModal({
  open,
  initialLessonId,
  onClose,
}: AirTutorialsModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 className="text-sm font-bold text-slate-900">
            Learn Air Cargo Operations
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-5">
          <AirTutorialsPanel initialLessonId={initialLessonId} />
        </div>
      </div>
    </div>
  );
}
