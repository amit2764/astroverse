import { useEffect, useRef, useState } from "react";

/** Holds the flow space of a bar that is position:fixed. The height is measured from the bar
 *  itself, so a bar that wraps to a second line, or changes size when its content arrives, never
 *  leaves a gap of the wrong size behind it. Measured on mount and on resize only: nothing here
 *  runs during a scroll. */
export default function FixedBarGap({
  of,
  className,
}: {
  of: React.RefObject<HTMLElement | null>;
  className?: string;
}) {
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    const el = of.current;
    if (!el) return;
    const measure = () => {
      const next = Math.round(el.getBoundingClientRect().height);
      setHeight((cur) => (cur === next ? cur : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [of]);
  return <div className={className} style={height ? { height } : undefined} aria-hidden />;
}

/** A ref holder for callers that would rather not import useRef for one bar. */
export function useBarRef() {
  return useRef<HTMLDivElement | null>(null);
}
