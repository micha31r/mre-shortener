import { createContext, useContext } from "react";
import type { ReactNode } from "react";


type Demo = {
  // The names of the targets that were clicked in the open scene, the latest one last.
  clicks: string[];

  // The name of the target under the cursor.
  pointedTarget: string | null;
  isPressing: boolean;
};

export const DemoContext = createContext<Demo>({
  clicks: [],
  pointedTarget: null,
  isPressing: false,
});

type TargetProps = {
  name: string;
  className: string;
  children: ReactNode;
};

/**
 * Something the cursor can press. It finds it by its name. HeroUI's classes react to the
 * attributes as they do to a real cursor.
 */
export function Target({ name, className, children }: TargetProps) {
  const { pointedTarget, isPressing } = useContext(DemoContext);
  const isPointedAt = pointedTarget === name;

  return (
    <div
      className={className}
      data-hovered={isPointedAt || undefined}
      data-pressed={(isPointedAt && isPressing) || undefined}
      data-target={name}
    >
      {children}
    </div>
  );
}

const LETTER_MILLISECONDS = 70;

type EnteredTextProps = {
  // Shows the text at once, not letter by letter.
  isPasted?: boolean;
  children: string;
};

/**
 * What was entered into the field that has the caret.
 */
export function EnteredText({ isPasted = false, children }: EnteredTextProps) {
  const parts = isPasted ? [children] : [...children];

  return parts.map((part, index) => {
    const animationDelay = `${index * LETTER_MILLISECONDS}ms`;
    const isLast = index === parts.length - 1;

    // Each letter has its own caret, which goes when the next letter comes.
    return (
      <span
        key={index}
        className="home-appear relative whitespace-pre"
        style={{ animationDelay, animationDuration: "1ms" }}
      >
        {part}
        <span
          aria-hidden
          className={`absolute inset-y-0 left-full border-r-2 border-focus ${isLast ? "" : "opacity-0 motion-safe:animate-[home-caret_steps(1)]"}`}
          style={{ animationDelay, animationDuration: `${LETTER_MILLISECONDS}ms` }}
        />
      </span>
    );
  });
}
