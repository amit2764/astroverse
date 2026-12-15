"use client";

import React from "react";

export function Spinner({ label }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-[13px] text-[var(--muted)]">
      <span className="spinner" aria-hidden />
      {label}
    </span>
  );
}

export function Banner({
  tone = "info",
  children,
  action,
}: {
  tone?: "info" | "error";
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className={`banner ${tone === "error" ? "banner-error" : ""}`} role={tone === "error" ? "alert" : "status"}>
      <div>{children}</div>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between">
      <h2 className="serif text-[19px] leading-tight">{children}</h2>
      {aside}
    </div>
  );
}

export function SkeletonBlock({ height = 80 }: { height?: number }) {
  return <div className="skeleton w-full" style={{ height }} aria-hidden />;
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="card p-6 text-center">
      <h3 className="serif text-[20px]">{title}</h3>
      <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--muted)]">{body}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Banner
      tone="error"
      action={
        onRetry ? (
          <button type="button" className="text-[12.5px] font-semibold underline" onClick={onRetry}>
            Try again
          </button>
        ) : null
      }
    >
      {message}
    </Banner>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={`chip flex-1 justify-center ${value === option.value ? "chip-active" : ""}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card-flat px-3 py-3 text-center">
      <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">{label}</div>
      <div className="serif mt-1 text-[17px] leading-tight">{value}</div>
    </div>
  );
}
