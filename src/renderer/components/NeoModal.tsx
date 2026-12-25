import React, { useEffect, useRef } from 'react';
import NeoButton from './NeoButton';

export interface NeoModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}

export const NeoModal: React.FC<NeoModalProps> = ({
  isOpen,
  onClose,
  title,
  icon,
  children,
  footer,
  maxWidth = 'md',
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const raf = requestAnimationFrame(() => {
      const container = modalRef.current;
      if (!container) return;
      if (!container.contains(document.activeElement)) {
        const preferred = container.querySelector<HTMLElement>(
          'input:not([disabled]), textarea:not([disabled]), select:not([disabled])'
        );
        preferred?.focus();
      }
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.pointerEvents = '';
      document.documentElement.style.pointerEvents = '';
      document.getElementById('root')?.removeAttribute('inert');
      const prev = previousFocusRef.current;
      if (prev && prev.isConnected && typeof prev.focus === 'function') {
        requestAnimationFrame(() => prev.focus());
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  let widthClass = 'max-w-md';
  if (maxWidth === 'sm') widthClass = 'max-w-sm';
  else if (maxWidth === 'lg') widthClass = 'max-w-lg';
  else if (maxWidth === 'xl') widthClass = 'max-w-xl';
  else if (maxWidth === '2xl') widthClass = 'max-w-2xl';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 modal-backdrop animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      <div
        ref={modalRef}
        className={`w-full ${widthClass} bg-surface rounded-2xl neo-raised-lg border border-border overflow-hidden flex flex-col max-h-[90vh]`}
        dir="rtl"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-border">
          <div className="flex items-center gap-3">
            {icon && (
              <div className="w-8 h-8 rounded-xl neo-inset-sm flex items-center justify-center text-primary text-sm font-bold">
                {icon}
              </div>
            )}
            <h3 className="text-base font-black text-text">{title}</h3>
          </div>
          <NeoButton
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="w-8 h-8 p-0 rounded-full hover:bg-danger-soft hover:text-danger text-secondary"
            title="داخستن"
          >
            ✕
          </NeoButton>
        </div>

        {/* Modal Body */}
        <div className="px-6 py-5 overflow-y-auto flex-1">{children}</div>

        {/* Modal Footer */}
        {footer && (
          <div className="px-6 py-4 bg-surface-hover border-t border-border flex items-center justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default NeoModal;
