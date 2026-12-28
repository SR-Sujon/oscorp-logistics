import { useState } from 'react';
import { AIR_LESSONS, type AirLessonId } from '../../data/airTutorials';

interface AirTutorialsPanelProps {
  initialLessonId?: AirLessonId;
}

export function AirTutorialsPanel({ initialLessonId }: AirTutorialsPanelProps) {
  const [selectedId, setSelectedId] = useState<AirLessonId>(
    initialLessonId ?? AIR_LESSONS[0].id
  );
  const lesson =
    AIR_LESSONS.find((l) => l.id === selectedId) ?? AIR_LESSONS[0];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-[240px_1fr]">
      <div className="space-y-1">
        {AIR_LESSONS.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => setSelectedId(l.id)}
            className={`w-full rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
              l.id === lesson.id
                ? 'border-indigo-300 bg-indigo-50 font-semibold text-indigo-900'
                : 'border-transparent text-slate-600 hover:bg-slate-100'
            }`}
          >
            <div className="font-mono text-[9.5px] text-slate-400">
              Lesson {l.order}
            </div>
            <div>{l.title}</div>
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
        <span
          className="inline-block rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold text-white"
          style={{ backgroundColor: lesson.accentColor }}
        >
          AIR CARGO BASICS · 0{lesson.order}
        </span>
        <h3 className="mt-2 text-lg font-bold text-slate-900">{lesson.title}</h3>
        <p className="text-xs font-medium text-indigo-700">{lesson.tagline}</p>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          {lesson.plainEnglish}
        </p>
        <div className="mt-4 rounded-lg border border-indigo-200 bg-white p-3 text-xs text-slate-700">
          <strong className="text-indigo-700">Control Tower Tip:</strong>{' '}
          {lesson.simTip}
        </div>
      </div>
    </div>
  );
}
