import { Info } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface InfoTooltipProps {
  title: string;
  description: string;
  className?: string;
}

interface PopoverCoords {
  top: number;
  left: number;
  placeAbove: boolean;
}

const POPOVER_WIDTH = 256;
const VIEWPORT_MARGIN = 12;

export function InfoTooltip({
  title,
  description,
  className = '',
}: InfoTooltipProps) {
  const triggerRef = useRef<HTMLSpanElement | null>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const placeAbove = rect.bottom + 140 > window.innerHeight;
    const rawLeft = rect.left + rect.width / 2 - POPOVER_WIDTH / 2;
    const clampedLeft = Math.max(
      VIEWPORT_MARGIN,
      Math.min(rawLeft, window.innerWidth - POPOVER_WIDTH - VIEWPORT_MARGIN)
    );
    const top = placeAbove ? rect.top - 8 : rect.bottom + 8;

    setCoords({ top, left: clampedLeft, placeAbove });
  }, []);

  const handleOpen = () => {
    updatePosition();
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onScrollOrResize = () => updatePosition();
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('scroll', onScrollOrResize, true);
    return () => {
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('scroll', onScrollOrResize, true);
    };
  }, [open, updatePosition]);

  return (
    <>
      <span
        ref={triggerRef}
        role="button"
        tabIndex={0}
        aria-label={`Info: ${title}`}
        onMouseEnter={handleOpen}
        onMouseLeave={handleClose}
        onFocus={handleOpen}
        onBlur={handleClose}
        onClick={(e) => {
          e.stopPropagation();
          if (open) handleClose();
          else handleOpen();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            handleClose();
          } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            if (open) handleClose();
            else handleOpen();
          }
        }}
        className={`inline-flex shrink-0 cursor-help items-center justify-center rounded-full p-0.5 text-slate-400 transition-colors hover:text-blue-600 focus:text-blue-600 focus:outline-none ${className}`}
      >
        <Info className="h-3.5 w-3.5" />
      </span>

      {open &&
        coords &&
        createPortal(
          <div
            role="tooltip"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: POPOVER_WIDTH,
              transform: coords.placeAbove ? 'translateY(-100%)' : undefined,
            }}
            className="pointer-events-none z-50 rounded-lg border border-slate-200 bg-white p-2.5 text-left shadow-lg ring-1 ring-slate-900/5"
          >
            <div className="text-[11px] font-semibold text-slate-900">
              {title}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed font-normal text-slate-600">
              {description}
            </p>
          </div>,
          document.body
        )}
    </>
  );
}
