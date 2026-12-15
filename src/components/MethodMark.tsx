import React from "react";
import type { SystemId } from "@/lib/systems/readings";

/**
 * One thin line-art symbol per reading method, drawn with strokes only.
 * No faces, no portraits: each method gets a mark that says what it does.
 */
export function MethodMark({ system, size = 40 }: { system: SystemId; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 40 40",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (system) {
    case "western":
      return (
        <svg {...common}>
          <circle cx="20" cy="20" r="7" />
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return (
              <line key={i} x1={20 + Math.cos(a) * 10.5} y1={20 + Math.sin(a) * 10.5} x2={20 + Math.cos(a) * 15} y2={20 + Math.sin(a) * 15} />
            );
          })}
        </svg>
      );
    case "vedic":
      return (
        <svg {...common}>
          <rect x="9" y="9" width="22" height="22" rx="2" />
          <path d="M20 9v22M9 20h22M9 9l22 22M31 9L9 31" opacity="0.6" />
          <circle cx="20" cy="20" r="2.4" />
        </svg>
      );
    case "progressions":
      return (
        <svg {...common}>
          <path d="M20 32a12 12 0 1 1 0-24" />
          <path d="M20 27a7 7 0 1 0 0-14" opacity="0.7" />
          <circle cx="20" cy="20" r="1.8" />
          <circle cx="32" cy="20" r="1.8" />
        </svg>
      );
    case "solarReturn":
      return (
        <svg {...common}>
          <circle cx="20" cy="20" r="5" />
          <ellipse cx="20" cy="20" rx="14" ry="6" transform="rotate(-22 20 20)" />
          <circle cx="31" cy="14" r="1.6" />
        </svg>
      );
    case "transits":
      return (
        <svg {...common}>
          <circle cx="20" cy="20" r="3.2" />
          <ellipse cx="20" cy="20" rx="14" ry="5.5" />
          <ellipse cx="20" cy="20" rx="14" ry="5.5" transform="rotate(60 20 20)" />
          <circle cx="33" cy="18" r="1.5" />
        </svg>
      );
    case "chaldean":
      return (
        <svg {...common}>
          <rect x="8" y="12" width="24" height="16" rx="3" />
          <path d="M14 24V17l4 5 4-5v7" />
          <path d="M25 17h3M26.5 17v7" opacity="0.8" />
        </svg>
      );
    case "tarot":
      return (
        <svg {...common}>
          <rect x="12" y="8" width="16" height="24" rx="2.5" />
          <path d="M20 14l1.7 4.3 4.3 1.7-4.3 1.7L20 26l-1.7-4.3L14 20l4.3-1.7z" />
        </svg>
      );
    case "numerology":
      return (
        <svg {...common}>
          <circle cx="20" cy="12" r="1.9" />
          <circle cx="13" cy="26" r="1.9" />
          <circle cx="27" cy="26" r="1.9" />
          <path d="M20 14v6M18 21l-4 4M22 21l4 4M15 27h10" opacity="0.65" />
        </svg>
      );
    case "chinese":
      return (
        <svg {...common}>
          <circle cx="20" cy="20" r="12" />
          <path d="M20 8a6 6 0 0 1 0 12 6 6 0 0 0 0 12" />
          <circle cx="20" cy="14" r="1.4" />
          <circle cx="20" cy="26" r="1.4" />
        </svg>
      );
    case "kp":
      return (
        <svg {...common}>
          <circle cx="20" cy="20" r="12" />
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return <line key={i} x1="20" y1="20" x2={20 + Math.cos(a) * 12} y2={20 + Math.sin(a) * 12} opacity={i % 3 === 0 ? 0.9 : 0.4} />;
          })}
        </svg>
      );
    case "jaimini":
      return (
        <svg {...common}>
          <path d="M8 26a12 12 0 0 1 24 0" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const a = Math.PI - (i / 6) * Math.PI;
            return <circle key={i} cx={20 + Math.cos(a) * 12} cy={26 - Math.sin(a) * 12} r="1.6" />;
          })}
        </svg>
      );
    case "prashna":
      return (
        <svg {...common}>
          <circle cx="20" cy="20" r="12" />
          <path d="M17 16a3 3 0 1 1 4.4 2.7c-.9.5-1.4 1.1-1.4 2.3" />
          <circle cx="20" cy="26" r="1.3" />
        </svg>
      );
    case "iching":
      return (
        <svg {...common}>
          {[10, 14.6, 19.2, 23.8, 28.4, 33].map((y, i) => (
            i === 2 ? (
              <g key={y}>
                <line x1="10" y1={y} x2="17" y2={y} />
                <line x1="23" y1={y} x2="30" y2={y} />
              </g>
            ) : (
              <line key={y} x1="10" y1={y} x2="30" y2={y} />
            )
          ))}
        </svg>
      );
    case "runes":
      return (
        <svg {...common}>
          <path d="M13 10v20M13 10l8 7M25 10v20M25 30l-6-6M33 12v16M33 12l-4 6" />
        </svg>
      );
    case "celtic":
      return (
        <svg {...common}>
          <rect x="15" y="9" width="10" height="14" rx="2" />
          <rect x="8" y="20" width="10" height="14" rx="2" opacity="0.75" />
          <rect x="22" y="20" width="10" height="14" rx="2" opacity="0.75" />
        </svg>
      );
    case "yesno":
      return (
        <svg {...common}>
          <circle cx="20" cy="20" r="12" />
          <path d="M20 8a12 12 0 0 0 0 24z" fill="currentColor" fillOpacity="0.25" stroke="none" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="20" cy="20" r="10" />
        </svg>
      );
  }
}
