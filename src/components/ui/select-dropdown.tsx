"use client";

import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utilities/format";

export interface SelectDropdownOption {
  value: string;
  label: string;
  description?: string;
}

export interface SelectDropdownProps {
  value: string;
  onChange: (value: string) => void;
  options: readonly SelectDropdownOption[];
  placeholder?: string;
  ariaLabel?: string;
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
}

/**
 * Impeccable-crafted accessible dropdown button & listbox.
 * - Zero external dependencies; native keyboard navigation (Arrows, Home, End, Enter, Escape).
 * - Calm clinical hairline surface, smooth rotating SVG chevron, tactile active press,
 *   active botanical tint + Check mark, and 36px-40px touch targets across viewports.
 */
export function SelectDropdown({
  value,
  onChange,
  options,
  placeholder = "Select an option",
  ariaLabel,
  size = "md",
  disabled = false,
  className,
}: SelectDropdownProps) {
  const [open, setOpen] = React.useState(false);
  const [highlightedIndex, setHighlightedIndex] = React.useState<number>(() =>
    Math.max(
      0,
      options.findIndex((o) => o.value === value)
    )
  );

  const containerRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const listboxId = React.useId();

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;

  React.useEffect(() => {
    if (open) {
      setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
    }
  }, [open, selectedIndex]);

  React.useEffect(() => {
    if (!open) return;

    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function selectOption(option: SelectDropdownOption) {
    onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleTriggerKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setHighlightedIndex((prev) => (prev + 1) % options.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setHighlightedIndex((prev) =>
          prev <= 0 ? options.length - 1 : prev - 1
        );
      }
    } else if (e.key === "Home" && open) {
      e.preventDefault();
      setHighlightedIndex(0);
    } else if (e.key === "End" && open) {
      e.preventDefault();
      setHighlightedIndex(options.length - 1);
    } else if ((e.key === "Enter" || e.key === " ") && open) {
      e.preventDefault();
      const chosen = options[highlightedIndex];
      if (chosen) selectOption(chosen);
    }
  }

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-xl border bg-white text-left transition-[border-color,background-color,box-shadow,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6B4E] focus-visible:ring-offset-1 active:scale-[0.99] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
          size === "sm" ? "h-9 px-3 text-xs" : "h-10 px-3.5 text-sm",
          open
            ? "border-[#2E6B4E] shadow-[0_0_0_3px_rgba(46,107,78,0.08)]"
            : "border-slate-200 hover:border-slate-300 hover:bg-[#FAFBF9]/60"
        )}
      >
        <span
          className={cn(
            "truncate font-medium",
            selectedOption ? "text-slate-900" : "text-slate-400"
          )}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ease-out",
            open && "rotate-180 text-[#2E6B4E]"
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          className="absolute left-0 right-0 z-40 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-slate-200/95 bg-white p-1 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.12),0_4px_12px_-4px_rgba(15,23,42,0.06)] ring-1 ring-slate-950/[0.03]"
        >
          {options.map((option, idx) => {
            const isSelected = option.value === value;
            const isHighlighted = idx === highlightedIndex;
            return (
              <li
                key={option.value}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setHighlightedIndex(idx)}
                onClick={() => selectOption(option)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 transition-colors duration-100 select-none",
                  size === "sm" ? "text-xs" : "text-sm",
                  isSelected
                    ? "bg-[#EAF3EE]/85 font-semibold text-[#1D4E38]"
                    : isHighlighted
                      ? "bg-slate-100/80 text-slate-950"
                      : "text-slate-700 hover:bg-slate-50"
                )}
              >
                <div className="min-w-0">
                  <p className="truncate">{option.label}</p>
                  {option.description && (
                    <p className="truncate text-[11px] font-normal text-slate-500">
                      {option.description}
                    </p>
                  )}
                </div>
                {isSelected && (
                  <Check
                    className="h-3.5 w-3.5 shrink-0 text-[#2E6B4E]"
                    aria-hidden="true"
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
