"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMounted } from "@/hooks/useMounted";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  closable?: boolean;
}

function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  className,
  closable = true,
}: DialogProps) {
  const mounted = useMounted();

  React.useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    if (!closable) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => {
      document.removeEventListener("keydown", handler);
    };
  }, [open, onClose, closable]);

  React.useEffect(() => {
    if (!open) return;
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close dialog"
        tabIndex={-1}
        onClick={closable ? onClose : undefined}
        className={cn("absolute inset-0 bg-black/60", !closable && "cursor-default")}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "relative z-10 max-h-[85vh] w-full max-w-lg overflow-auto rounded-lg border border-border bg-popover text-popover-foreground shadow-2xl",
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div className="space-y-1">
            {title ? <h2 className="text-sm font-semibold">{title}</h2> : null}
            {description ? (
              <p className="text-xs text-muted-foreground">{description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            tabIndex={closable ? 0 : -1}
            className={cn(
              "rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              !closable && "hidden",
            )}
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="px-5 py-4 text-sm">{children}</div>
        {footer ? (
          <div className="flex justify-end gap-2 border-t border-border px-5 py-3">{footer}</div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}

export { Dialog };
