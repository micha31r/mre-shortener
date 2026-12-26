import { HomeDemoFrame } from "mre-core/ui";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

import { AdminWindow } from "./home_demo_admin";
import { BrowserWindow, ChatWindow, TelemetryWindow } from "./home_demo_apps";
import { SCENES, STEPS } from "./home_demo_steps";
import { DemoContext } from "./home_demo_target";
import "./home_demo.css";


type Phase = "resting" | "moving" | "hovering" | "pressing";

const HOVER_MILLISECONDS = 180;
const PRESS_MILLISECONDS = 140;

type CursorPlace = {
  x: number;
  y: number;
  milliseconds: number;
};

/**
 * Plays someone who shortens a link, shares it and changes its preview.
 */
export function HomeDemo() {
  const [isStill] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [isPlaying, setIsPlaying] = useState(!isStill);
  const [stepIndex, setStepIndex] = useState(() => (isStill ? findLastStep("shorten") : 0));
  const [phase, setPhase] = useState<Phase>("resting");
  const [place, setPlace] = useState<CursorPlace | null>(null);
  const isPageVisible = useSyncExternalStore(subscribeToVisibility, () => !document.hidden);
  const stage = useRef<HTMLDivElement>(null);

  const step = STEPS[stepIndex];
  const nextIndex = (stepIndex + 1) % STEPS.length;
  const nextTarget = STEPS[nextIndex].click;
  const doneSteps = STEPS.slice(findFirstStep(step.scene), stepIndex + 1);

  useLayoutEffect(() => {
    const { width, height } = stage.current!.getBoundingClientRect();
    setPlace({ x: width * 0.42, y: height * 0.6, milliseconds: 0 });
  }, []);

  useEffect(() => {
    if (!isPlaying || !isPageVisible || !place) {
      return;
    }

    const timer = setTimeout(
      () => {
        switch (phase) {
          case "resting": {
            if (nextTarget === undefined) {
              setStepIndex(nextIndex);
              break;
            }

            const { x, y } = findPlace(stage.current!, nextTarget);
            const distance = Math.hypot(x - place.x, y - place.y);
            setPlace({ x, y, milliseconds: Math.min(400 + distance, 950) });
            setPhase("moving");
            break;
          }
          case "moving":
            setPhase("hovering");
            break;
          case "hovering":
            setPhase("pressing");
            break;
          case "pressing":
            setStepIndex(nextIndex);
            setPhase("resting");
        }
      },
      {
        resting: step.milliseconds,
        moving: place.milliseconds,
        hovering: HOVER_MILLISECONDS,
        pressing: PRESS_MILLISECONDS,
      }[phase],
    );

    return () => clearTimeout(timer);
  }, [isPlaying, isPageVisible, phase, place, stepIndex]);

  function openScene(id: string) {
    setStepIndex(isPlaying ? findFirstStep(id) : findLastStep(id));
    setPhase("resting");
  }

  const isOnTarget = phase === "hovering" || phase === "pressing";

  return (
    <HomeDemoFrame
      scenes={SCENES}
      openId={step.scene}
      onOpen={openScene}
      isPlaying={isPlaying}
      onTogglePlaying={() => setIsPlaying(!isPlaying)}
    >
      <DemoContext
        value={{
          clicks: doneSteps.flatMap(({ click }) => click ?? []),
          pointedTarget: isPlaying && isOnTarget ? nextTarget! : null,
          isPressing: phase === "pressing",
        }}
      >
        <div
          ref={stage}
          className="pointer-events-none relative grid h-[36rem] grid-rows-2 gap-4 sm:gap-8 lg:h-[30rem] lg:grid-cols-[3fr_2fr] lg:grid-rows-1"
        >
          <AdminWindow page={step.page} toast={doneSteps.findLast(({ toast }) => toast)?.toast} />
          {step.scene === "shorten" ? <BrowserWindow /> : null}
          {step.scene === "count" ? <TelemetryWindow /> : null}
          {step.scene === "preview" ? <ChatWindow /> : null}
          {place ? (
            <Cursor place={place} isPressing={phase === "pressing"} isShown={isPlaying} />
          ) : null}
        </div>
      </DemoContext>
    </HomeDemoFrame>
  );
}

function findFirstStep(scene: string): number {
  return STEPS.findIndex((step) => step.scene === scene);
}

function findLastStep(scene: string): number {
  return STEPS.findLastIndex((step) => step.scene === scene);
}

function subscribeToVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

/**
 * Finds where the cursor goes on a target, clear of its text.
 */
function findPlace(stage: HTMLElement, target: string) {
  const stageBox = stage.getBoundingClientRect();
  const box = stage.querySelector(`[data-target="${target}"]`)!.getBoundingClientRect();

  return {
    x: box.left - stageBox.left + box.width * 0.72,
    y: box.top - stageBox.top + box.height * 0.6,
  };
}

type CursorProps = {
  place: CursorPlace;
  isPressing: boolean;
  isShown: boolean;
};

/**
 * Moves sideways and down with different easings, which bends its path.
 */
function Cursor({ place, isPressing, isShown }: CursorProps) {
  const duration = `${place.milliseconds}ms`;

  return (
    <div
      aria-hidden
      className={`absolute top-0 left-0 z-20 transition-[translate,opacity] ease-[cubic-bezier(0.45,0,0.1,1)] ${isShown ? "" : "opacity-0"}`}
      style={{ translate: `${place.x}px 0`, transitionDuration: duration }}
    >
      <div
        className="transition-[translate] ease-[cubic-bezier(0.3,0,0.3,1)]"
        style={{ translate: `0 ${place.y}px`, transitionDuration: duration }}
      >
        <span
          className={`absolute -top-4 -left-4 size-8 rounded-full bg-accent/40 ${isPressing ? "scale-50" : "scale-125 opacity-0 transition duration-400"}`}
        />
        <svg
          className={`absolute -top-[5px] -left-2 size-8 origin-top-left drop-shadow-md transition-transform duration-100 ${isPressing ? "scale-[0.85]" : ""}`}
          viewBox="0 0 24 24"
        >
          <path
            d="M6 4v15.2l3.7-3.5 2.4 5.6 2.7-1.1-2.4-5.6h5.1z"
            fill="black"
            stroke="white"
            strokeLinejoin="round"
            strokeWidth="1.5"
          />
        </svg>
      </div>
    </div>
  );
}
