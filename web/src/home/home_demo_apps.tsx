import { ArrowUp } from "@gravity-ui/icons";
import { buttonVariants } from "@heroui/react";
import { HomeWindow } from "mre-core/ui";
import { useContext, useEffect, useRef, useState } from "react";

import { CODES, CUSTOM_TITLE, DESCRIPTION, DOMAIN, LONG_ADDRESS } from "./home_demo_steps";
import { DemoContext, EnteredText, Target } from "./home_demo_target";


const DISHES = [
  { name: "Grilled peaches", price: 12 },
  { name: "Tomato tart", price: 16 },
  { name: "Corn soup", price: 11 },
  { name: "Lemon sorbet", price: 9 },
  { name: "Mint lemonade", price: 6 },
  { name: "Iced coffee", price: 5 },
];

/**
 * A browser with the page whose address is too long.
 */
export function BrowserWindow() {
  const { clicks } = useContext(DemoContext);

  return (
    <HomeWindow className="min-h-0" title="Summer menu">
      <div className="p-3 lg:p-4">
        <Target
          className="rounded-full bg-fill px-4 py-2 transition-colors data-hovered:bg-fill-hover"
          name="long address"
        >
          <p className={`truncate ${clicks.at(-1) === "long address" ? "bg-accent/25" : ""}`}>
            {LONG_ADDRESS}
          </p>
        </Target>
      </div>
      <div className="px-5 py-2 lg:px-8 lg:py-6">
        <p className="mb-3 text-2xl font-semibold tracking-tight lg:mb-6 lg:text-3xl">
          Summer menu
        </p>
        <ul className="flex flex-col gap-2 lg:gap-4 lg:text-base">
          {DISHES.map(({ name, price }) => (
            <li key={name} className="flex justify-between max-lg:nth-[n+5]:hidden">
              {name}
              <span className="text-muted">{price}</span>
            </li>
          ))}
        </ul>
      </div>
    </HomeWindow>
  );
}

const SOURCES = ["poster", "newsletter", "LinkedIn", "Direct"];

// How often each source opened the link, after no, one and two codes were shared.
const OPENED = [
  [12, 8, 46, 31],
  [142, 8, 49, 32],
  [151, 97, 51, 34],
];

// How high the bar of each day is, in percent. The last one is today.
const DAYS = [
  [14, 22, 18, 30, 26, 12, 16, 34, 28, 24, 38, 31, 20, 8],
  [14, 22, 18, 30, 26, 12, 16, 34, 28, 24, 38, 31, 20, 62],
  [14, 22, 18, 30, 26, 12, 16, 34, 28, 24, 38, 31, 20, 100],
];

/**
 * The statistics of a link in the telemetry service.
 */
export function TelemetryWindow() {
  const { clicks } = useContext(DemoContext);
  const sharedCount = clicks.filter((name) => CODES.includes(name)).length;
  const opened = OPENED[sharedCount];
  const most = Math.max(...opened);

  return (
    <HomeWindow className="min-h-0" title="Telemetry">
      <div className="flex min-h-0 grow flex-col gap-3 p-4 lg:gap-5 lg:p-6">
        <div>
          <p className="text-muted">/meetup opened</p>
          <p className="text-3xl font-semibold tracking-tight">
            <Count value={opened.reduce((total, count) => total + count)} />
          </p>
        </div>
        <div className="flex grow gap-1 overflow-hidden border-b border-separator max-lg:hidden">
          {DAYS[sharedCount].map((height, index) => (
            <div
              key={index}
              className={`grow rounded-t transition-[translate] duration-1200 ease-out ${index === DAYS[0].length - 1 ? "bg-accent" : "bg-accent/30"}`}
              style={{ translate: `0 ${100 - height}%` }}
            />
          ))}
        </div>
        <div>
          <p className="mb-2 text-muted max-lg:hidden">By source</p>
          <div className="relative h-32">
            {SOURCES.map((source, index) => {
              const rank = opened.filter((count) => count > opened[index]).length;
              const isCode = CODES.includes(source);

              return (
                <div
                  key={source}
                  className={`absolute inset-x-0 top-0 h-1/4 bg-surface pb-1 transition-[translate] duration-700 ${isCode ? "z-10" : ""}`}
                  style={{ translate: `0 ${rank * 100}%` }}
                >
                  <div className="relative flex h-full items-center justify-between overflow-hidden rounded-md px-2">
                    <span
                      className={`absolute inset-0 rounded-md transition-[translate] duration-1200 ease-out ${isCode ? "bg-accent/30" : "bg-default"}`}
                      style={{ translate: `${(opened[index] / most) * 100 - 100}% 0` }}
                    />
                    <span className="relative">{source}</span>
                    <span className="relative">
                      <Count value={opened[index]} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </HomeWindow>
  );
}

const COUNT_MILLISECONDS = 1200;

/**
 * A number that runs to its next value.
 */
function Count({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const latest = useRef(value);

  useEffect(() => {
    const from = latest.current;
    const startedAt = performance.now();

    function run() {
      const progress = Math.min((performance.now() - startedAt) / COUNT_MILLISECONDS, 1);
      latest.current = Math.round(value + (from - value) * (1 - progress) ** 3);
      setShown(latest.current);

      if (progress < 1) {
        frame = requestAnimationFrame(run);
      }
    }

    let frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <span className="tabular-nums">{shown}</span>;
}

/**
 * A chat that shows the link with its custom preview.
 */
export function ChatWindow() {
  const { clicks } = useContext(DemoContext);
  const isSent = clicks.includes("Send");

  return (
    <HomeWindow className="min-h-0" title="Sam">
      <div className="flex min-h-0 grow flex-col gap-2 p-3 lg:p-4">
        <p className="w-fit rounded-2xl bg-default px-4 py-2">When is the meetup?</p>
        <div
          className={`mt-auto w-52 self-end overflow-hidden rounded-2xl bg-default lg:w-64 ${isSent ? "home-appear" : "invisible"}`}
        >
          <img alt="" className="h-12 w-full object-cover lg:h-32" src="/home_backdrop.webp" />
          <div className="px-4 py-1.5 lg:py-2.5">
            <p className="font-medium">{CUSTOM_TITLE}</p>
            <p>{DESCRIPTION}</p>
            <p className="text-muted">{DOMAIN}</p>
          </div>
        </div>
        <div className="flex items-center rounded-full bg-fill p-1 lg:mt-2">
          <Target className="grow px-3" name="message">
            {clicks.includes("message") && !isSent ? (
              <EnteredText isPasted>{`${DOMAIN}/meetup`}</EnteredText>
            ) : (
              <span className="text-muted">Message</span>
            )}
          </Target>
          <Target className={buttonVariants({ isIconOnly: true, size: "sm" })} name="Send">
            <ArrowUp />
          </Target>
        </div>
      </div>
    </HomeWindow>
  );
}
