"use client";

import { Icon } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import type {
  LookupOption,
  LookupOptionKind,
  LookupPlatform,
} from "./creator-lookup-types";

const cache = new Map<string, LookupOption[]>();

async function fetchOptions(
  kind: LookupOptionKind,
  query: string,
  platform?: LookupPlatform,
) {
  const key = [kind, query.trim().toLowerCase(), platform ?? ""].join("|");
  const hit = cache.get(key);
  if (hit) return hit;
  const response = await fetch("/api/creator-lookup/options", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, query: query.trim(), platform }),
  });
  if (!response.ok) throw new Error("options unavailable");
  const data = (await response.json()) as { items?: LookupOption[] };
  const items = Array.isArray(data.items) ? data.items : [];
  cache.set(key, items);
  return items;
}

type Common = {
  kind: LookupOptionKind;
  label: string;
  placeholder: string;
  platform?: LookupPlatform;
  /** Shown when the provider cannot be reached, filtered by the typed text. */
  fallback?: LookupOption[];
  /** Offers the typed text itself as a value (value "" = match by name). */
  allowFreeText?: boolean;
  disabled?: boolean;
};

/**
 * Searchable filter value picker backed by the provider's filter-value endpoints.
 * Single mode shows the chosen value with a clear button; multi mode collects chips.
 */
export function LookupPicker(
  props: Common &
    (
      | {
          multiple?: false;
          value: LookupOption | null;
          onChange: (value: LookupOption | null) => void;
        }
      | {
          multiple: true;
          value: LookupOption[];
          onChange: (value: LookupOption[]) => void;
          max?: number;
        }
    ),
) {
  const { kind, label, placeholder, platform, fallback, allowFreeText, disabled } =
    props;
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<LookupOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);
  const selected = props.multiple ? props.value : props.value ? [props.value] : [];
  const showInput = props.multiple || !props.value || editing;

  // Locations need a query; the other kinds list popular values on focus.
  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (kind === "locations" && q.length < 2) {
      setItems([]);
      setLoading(false);
      return;
    }
    let live = true;
    setLoading(true);
    const timer = setTimeout(() => {
      fetchOptions(kind, q, platform)
        .then((found) => {
          if (!live) return;
          setItems(found);
          setFailed(false);
        })
        .catch(() => {
          if (!live) return;
          setFailed(true);
          setItems(
            (fallback ?? []).filter((o) =>
              o.label.toLowerCase().includes(q.toLowerCase()),
            ),
          );
        })
        .finally(() => live && setLoading(false));
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [open, query, kind, platform, fallback]);

  const free = query.trim();
  const options: LookupOption[] = [
    ...items.filter((o) => !selected.some((s) => s.value === o.value && s.label === o.label)),
    ...(allowFreeText &&
    free &&
    !items.some((o) => o.label.toLowerCase() === free.toLowerCase())
      ? [{ value: "", label: free, detail: "Match by name" }]
      : []),
  ];

  useLayoutEffect(() => {
    const popup = list.current;
    const anchor = input.current;
    if (!popup) return;
    // The input unmounts once a single value is chosen; the list must close with it.
    const show = !!anchor && open && (options.length > 0 || loading || (kind === "locations" && free.length < 2));
    if (!show) {
      if (popup.matches(":popover-open")) popup.hidePopover();
      return;
    }
    const position = () => {
      const rect = anchor!.getBoundingClientRect();
      Object.assign(popup.style, {
        left: `${rect.left}px`,
        top: `${rect.bottom + 4}px`,
        width: `${Math.max(rect.width, 220)}px`,
        maxHeight: `${Math.max(120, Math.min(280, window.innerHeight - rect.bottom - 14))}px`,
      });
    };
    if (!popup.matches(":popover-open")) popup.showPopover();
    position();
    const scroll = (event: Event) => {
      if (!popup.contains(event.target as Node)) position();
    };
    window.addEventListener("resize", position);
    document.addEventListener("scroll", scroll, true);
    return () => {
      window.removeEventListener("resize", position);
      document.removeEventListener("scroll", scroll, true);
    };
  });

  function choose(option: LookupOption) {
    if (props.multiple) {
      if (props.value.length < (props.max ?? 10))
        props.onChange([...props.value, option]);
      setQuery("");
      input.current?.focus();
    } else {
      props.onChange(option);
      setQuery("");
      setEditing(false);
      setOpen(false);
    }
    setActive(0);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      if (options.length)
        setActive(
          (active + (event.key === "ArrowDown" ? 1 : -1) + options.length) %
            options.length,
        );
    } else if (event.key === "Enter") {
      // Never submits the surrounding search form while choosing a value.
      event.preventDefault();
      if (open && options[active]) choose(options[active]);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    } else if (
      event.key === "Backspace" &&
      !query &&
      props.multiple &&
      props.value.length
    ) {
      props.onChange(props.value.slice(0, -1));
    }
  }

  return (
    <div className={cn("lookup-picker", disabled && "is-disabled")}>
      {!showInput && props.value && !props.multiple ? (
        <div className="lookup-picker-value">
          <button
            type="button"
            className="lookup-picker-current"
            aria-label={`${label}: ${props.value.label}. Change`}
            disabled={disabled}
            onClick={() => {
              setEditing(true);
              setOpen(true);
              requestAnimationFrame(() => input.current?.focus());
            }}
          >
            {props.value.label}
          </button>
          <button
            type="button"
            className="select-clear"
            aria-label={`Clear ${label}`}
            disabled={disabled}
            onClick={() => props.onChange(null)}
          >
            <Icon name="X" size={14} />
          </button>
        </div>
      ) : (
        <div className="lookup-picker-input">
          <Icon name="Search" size={14} />
          <input
            ref={input}
            className="input"
            role="combobox"
            aria-label={label}
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={
              open && options[active] ? `${listId}-${active}` : undefined
            }
            placeholder={placeholder}
            value={query}
            disabled={disabled}
            maxLength={80}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
              setActive(0);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => {
              setOpen(false);
              setEditing(false);
              setQuery("");
            }}
            onKeyDown={onKeyDown}
          />
        </div>
      )}
      {props.multiple && props.value.length > 0 && (
        <div className="lookup-picker-chips">
          {props.value.map((option) => (
            <span className="lookup-chip" key={option.value + option.label}>
              {option.label}
              <button
                type="button"
                aria-label={`Remove ${option.label}`}
                disabled={disabled}
                onClick={() =>
                  props.onChange(
                    props.value.filter(
                      (v) => !(v.value === option.value && v.label === option.label),
                    ),
                  )
                }
              >
                <Icon name="X" size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
      <div
        ref={list}
        id={listId}
        popover="manual"
        role="listbox"
        aria-label={label}
        className="select-popover lookup-picker-list"
        onMouseDown={(event) => event.preventDefault()}
      >
        {kind === "locations" && free.length < 2 ? (
          <p className="lookup-picker-hint">Type a country, region or city.</p>
        ) : loading && !options.length ? (
          <p className="lookup-picker-hint">Searching…</p>
        ) : (
          options.map((option, index) => (
            <div
              key={option.value + option.label}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={false}
              className={cn("select-option", index === active && "is-active")}
              onMouseMove={() => setActive(index)}
              onClick={() => choose(option)}
            >
              <span>{option.label}</span>
              {option.detail && <small>{option.detail}</small>}
            </div>
          ))
        )}
        {failed && !loading && (
          <p className="lookup-picker-hint">Suggestions are unavailable right now.</p>
        )}
      </div>
    </div>
  );
}
