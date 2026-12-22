interface CalligraphicHeadingProps {
  text: string;
  as?: 'h1' | 'h2' | 'p';
  colorClass?: string;
  className?: string;
  startDelayMs?: number;
  charStepMs?: number;
}

/**
 * Renders text in artistic Vietnamese-friendly Dancing Script calligraphy
 * with a graceful character-by-character golden ink reveal animation.
 */
export function CalligraphicHeading({
  text,
  as = 'h2',
  colorClass = 'text-[#f6e28b]',
  className = '',
  startDelayMs = 100,
  charStepMs = 55,
}: CalligraphicHeadingProps) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  let runningIdx = 0;

  const content = words.map((word, wIdx) => (
    <span key={`${word}-${wIdx}`} className="inline-flex whitespace-nowrap">
      {Array.from(word).map((ch) => {
        const idx = runningIdx;
        runningIdx += 1;
        return (
          <span
            key={`${wIdx}-${idx}`}
            aria-hidden="true"
            className="animate-calligraphy-char"
            style={{ animationDelay: `${startDelayMs + idx * charStepMs}ms` }}
          >
            {ch}
          </span>
        );
      })}
    </span>
  ));

  const sharedProps = {
    'aria-label': text,
    className: `flex flex-wrap items-center justify-center gap-x-2 text-center font-script font-bold leading-[1.2] ${colorClass} ${className}`,
  };

  if (as === 'h1') {
    return <h1 {...sharedProps}>{content}</h1>;
  }
  if (as === 'p') {
    return <p {...sharedProps}>{content}</p>;
  }
  return <h2 {...sharedProps}>{content}</h2>;
}
