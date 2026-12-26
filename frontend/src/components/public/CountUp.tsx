import { useEffect, useState } from "react";
import { useReveal } from "@/hooks/useReveal";

/**
 * Animated number: counts from 0 to the numeric part of `value`
 * (e.g. "+50") the first time it becomes visible.
 */
export function CountUp({
  value,
  duration = 1300,
  className,
}: {
  value: string;
  duration?: number;
  className?: string;
}) {
  const { ref, visible } = useReveal<HTMLSpanElement>();
  const match = /^(\D*)(\d+)(\D*)$/.exec(value);
  const target = match ? Number(match[2]) : null;
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!visible || target === null) return;

    const reduceMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion || typeof requestAnimationFrame === "undefined") {
      setCurrent(target);
      return;
    }

    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCurrent(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, target, duration]);

  if (!match || target === null) {
    return (
      <span ref={ref} className={className}>
        {value}
      </span>
    );
  }

  return (
    <span ref={ref} className={className}>
      {match[1]}
      {current}
      {match[3]}
    </span>
  );
}
