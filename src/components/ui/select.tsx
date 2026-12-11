"use client";

import { cn } from "@/lib/cn";
import { Check, ChevronDown, X } from "lucide-react";
import {
Children,
isValidElement,
useEffect,
useId,
useLayoutEffect,
useRef,
useState,
type ComponentPropsWithRef,
type ReactNode,
} from "react";

export type SelectOption = { value: string; label: string; disabled?: boolean };
export type SelectProps = Omit<
  ComponentPropsWithRef<"button">,
  "onChange" | "value" | "children" | "onClick" | "onKeyDown" | "ref"
> & {
  value: string;
  children?: ReactNode;
  options?: readonly SelectOption[];
  required?: boolean;
  /** Shows a clear (×) button in place of the chevron while the value differs from `clearValue`. */
  clearable?: boolean;
  clearValue?: string;
  onValueChange?: (value: string) => void;
  onChange?: (event: { target: { value: string } }) => void;
};
function optionsFrom(children: ReactNode): SelectOption[] {
  return Children.toArray(children).flatMap((child) => {
    if (
      !isValidElement<{
        value?: string;
        disabled?: boolean;
        children?: ReactNode;
      }>(child)
    )
      return [];
    if (child.type !== "option") return optionsFrom(child.props.children);
    const label = Children.toArray(child.props.children).join("");
    return [
      {
        value: String(child.props.value ?? label),
        label,
        disabled: !!child.props.disabled,
      },
    ];
  });
}

/** Select-only combobox. The popover stays in the theme tree and uses the browser's
 * top layer, so it is not clipped by cards and works inside modal dialogs. */
export function Select({
  value,
  onChange,
  onValueChange,
  options: suppliedOptions,
  children,
  disabled,
  id,
  className = "",
  name,
  required,
  clearable = false,
  clearValue = "",
  "aria-label": label,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  ...triggerProps
}: SelectProps) {
  const generatedId = useId();
  const listId = `${id || generatedId}-options`;
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const search = useRef({ text: "", time: 0 });
  const options = suppliedOptions || optionsFrom(children);
  const selected = options.findIndex((option) => option.value === value);
  const close = () => {
    list.current?.hidePopover();
    setOpen(false);
  };
  function show() {
    if (disabled || !options.some(option => !option.disabled)) return;
    setActive(
      selected >= 0 && !options[selected].disabled
        ? selected
        : Math.max(
            0,
            options.findIndex((o) => !o.disabled),
          ),
    );
    setOpen(true);
  }
  function choose(index: number) {
    const option = options[index];
    if (!option || option.disabled) return;
    close();
    trigger.current?.focus();
    onChange?.({ target: { value: option.value } });
    onValueChange?.(option.value);
  }
  useLayoutEffect(() => {
    if (!open || disabled || !trigger.current || !list.current) return;
    const popup = list.current;
    function position() {
      const rect = trigger.current!.getBoundingClientRect();
      const gap = 6,
        margin = 10;
      const below = window.innerHeight - rect.bottom - gap - margin;
      const above = rect.top - gap - margin;
      const up = below < Math.min(popup.scrollHeight, 240) && above > below;
      const width = Math.min(
        Math.max(rect.width, 180),
        window.innerWidth - margin * 2,
      );
      Object.assign(popup.style, {
        width: `${width}px`,
        left: `${Math.max(margin, Math.min(rect.left, window.innerWidth - width - margin))}px`,
        top: up ? "auto" : `${rect.bottom + gap}px`,
        bottom: up ? `${window.innerHeight - rect.top + gap}px` : "auto",
        maxHeight: `${Math.max(60, Math.min(300, up ? above : below))}px`,
      });
    }
    popup.showPopover();
    position();
    const scroll = (event: Event) => {
      if (!popup.contains(event.target as Node)) position();
    };
    window.addEventListener("resize", position);
    document.addEventListener("scroll", scroll, true);
    return () => {
      window.removeEventListener("resize", position);
      document.removeEventListener("scroll", scroll, true);
      if (popup.matches(":popover-open")) popup.hidePopover();
    };
  }, [open, disabled]);
  useEffect(() => {
    if (open)
      list.current
        ?.querySelector(`[data-index="${active}"]`)
        ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);
  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);
  const canClear = clearable && !disabled && value !== clearValue;
  const clearLabel = `Clear ${label || options[selected]?.label || "selection"}`;
  const control = (
    <>
      <button
        {...triggerProps}
        ref={trigger}
        id={id}
        type="button"
        role="combobox"
        className={cn("select-trigger", !clearable && className)}
        disabled={disabled}
        aria-label={label}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-required={required}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        data-value={value}
        onClick={() => (open ? close() : show())}
        onKeyDown={(event) => {
          const key = event.key;
          if (key === "Escape" && open) {
            event.preventDefault();
            event.stopPropagation();
            close();
            return;
          }
          if (key === "Tab") {
            close();
            return;
          }
          if (["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) {
            event.preventDefault();
            if (!open) {
              show();
              return;
            }
            const enabled = options
              .map((o, i) => (o.disabled ? -1 : i))
              .filter((i) => i >= 0);
            const current = enabled.indexOf(active);
            setActive(
              key === "Home"
                ? enabled[0]
                : key === "End"
                  ? enabled.at(-1)!
                  : (enabled[
                      (current +
                        (key === "ArrowDown" ? 1 : -1) +
                        enabled.length) %
                        enabled.length
                    ] ?? 0),
            );
          } else if (key === "Enter" || key === " ") {
            event.preventDefault();
            open ? choose(active) : show();
          } else if (
            key.length === 1 &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey
          ) {
            event.preventDefault();
            const text =
              (Date.now() - search.current.time > 700
                ? ""
                : search.current.text) + key.toLowerCase();
            search.current = { text, time: Date.now() };
            const index = options.findIndex(
              (o) => !o.disabled && o.label.toLowerCase().startsWith(text),
            );
            if (!open) show();
            if (index >= 0) setActive(index);
          }
        }}
      >
        <span className="select-value">
          {options[selected]?.label || "Select an option"}
        </span>
        <ChevronDown className="select-chevron" size={16} aria-hidden="true" />
      </button>
      {name && (
        <input type="hidden" name={name} value={value} disabled={disabled} />
      )}
      <div
        ref={list}
        id={listId}
        popover="auto"
        role="listbox"
        className="select-popover"
        aria-label={label || "Options"}
        aria-labelledby={labelledBy}
        onToggle={(event) => {
          if (event.newState === "closed") setOpen(false);
        }}
        onMouseDown={(event) => event.preventDefault()}
      >
        {options.map((option, index) => (
          <div
            key={`${option.value}-${index}`}
            role="option"
            id={`${listId}-${index}`}
            aria-selected={option.value === value}
            aria-disabled={option.disabled || undefined}
            data-index={index}
            data-value={option.value}
            className={`select-option ${active === index ? "is-active" : ""}`}
            onMouseMove={() => !option.disabled && setActive(index)}
            onClick={() => choose(index)}
          >
            <span>{option.label}</span>
            {option.value === value && <Check size={16} aria-hidden="true" />}
          </div>
        ))}
      </div>
    </>
  );
  if (!clearable) return control;
  // The clear button is a sibling of the trigger: buttons cannot be nested.
  return (
    <span className={cn("select-clearable", canClear && "has-clear", className)}>
      {control}
      {canClear && (
        <button
          type="button"
          className="select-clear"
          aria-label={clearLabel}
          title="Clear"
          onClick={() => {
            close();
            onChange?.({ target: { value: clearValue } });
            onValueChange?.(clearValue);
            trigger.current?.focus();
          }}
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </span>
  );
}
