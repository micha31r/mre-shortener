import {
  Check,
  ChevronRight,
  Clock,
  Copy,
  Lock,
  Magnifier,
  Picture,
  Plus,
  TrashBin,
  Xmark,
} from "@gravity-ui/icons";
import { buttonVariants } from "@heroui/react";
import { HomeWindow } from "mre-core/ui";
import { useContext, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

import { CODES, CUSTOM_TITLE, DESCRIPTION, DOMAIN, LONG_ADDRESS } from "./home_demo_steps";
import type { Page } from "./home_demo_steps";
import { DemoContext, EnteredText, Target } from "./home_demo_target";


type DemoLink = {
  slug: string;
  destination: string;
  date: string;
  codes?: string[];
  icon?: ReactNode;
  state?: string;
};

const NEW_LINK: DemoLink = { slug: "menu", destination: LONG_ADDRESS, date: "3 Jan 2026" };

const LINKS: DemoLink[] = [
  {
    slug: "meetup",
    destination: "https://example.com/events/2026/spring-meetup",
    date: "2 Jan 2026",
    codes: CODES,
    icon: <Picture />,
    state: "Preview",
  },
  {
    slug: "photos",
    destination: "https://example.com/albums/8f3c1b7e",
    date: "28 Dec 2025",
    icon: <Lock />,
    state: "Password",
  },
  {
    slug: "sale",
    destination: "https://example.com/shop/collections/winter",
    date: "15 Dec 2025",
    icon: <Clock />,
    state: "Until 31 Jan",
  },
];

const ICON_BUTTON = buttonVariants({ isIconOnly: true, size: "sm", variant: "ghost" });

type AdminWindowProps = {
  page: Page;
  toast?: string;
};

/**
 * A picture of the admin page. Only the cursor of the demo presses its buttons.
 */
export function AdminWindow({ page, toast }: AdminWindowProps) {
  return (
    <HomeWindow className="min-h-0" title="Shortener">
      <div className="relative flex min-h-0 grow flex-col bg-background">
        {page === "links" ? <LinksPage /> : <LinkPage page={page} />}
        {toast ? (
          <div className="absolute inset-x-0 bottom-3 flex justify-center lg:bottom-5">
            <p
              key={toast}
              className="rounded-3xl bg-surface px-4 py-3 font-medium shadow-overlay motion-safe:animate-[home-toast_2400ms_forwards]"
            >
              {toast}
            </p>
          </div>
        ) : null}
      </div>
    </HomeWindow>
  );
}

function TopBar({ title, button }: { title: ReactNode; button: ReactNode }) {
  return (
    <div className="flex h-12 shrink-0 items-center justify-between border-b border-separator pr-2 pl-4 lg:h-14 lg:pr-3 lg:pl-5">
      <div className="flex items-center gap-2 font-medium">{title}</div>
      {button}
    </div>
  );
}

function LinksPage() {
  const { clicks } = useContext(DemoContext);
  const links = clicks.includes("Create link") ? [NEW_LINK, ...LINKS] : LINKS;

  return (
    <>
      <TopBar
        title="Links"
        button={
          <Target className={buttonVariants({ size: "sm" })} name="New link">
            <Plus />
            New link
          </Target>
        }
      />
      <div className="home-appear flex flex-col gap-4 p-3 lg:p-5">
        <div className="flex h-9 items-center gap-2 rounded-field bg-fill px-3 text-muted max-lg:hidden">
          <Magnifier />
          Search
        </div>
        <p className="text-muted max-lg:hidden">{links.length} links</p>
        <div className="flex flex-col gap-3">
          {links.map((link) => (
            <LinkCard key={link.slug} link={link} />
          ))}
        </div>
      </div>
    </>
  );
}

function LinkCard({ link }: { link: DemoLink }) {
  const { slug, destination, codes, icon, state, date } = link;

  return (
    <Target
      className="group flex flex-col gap-3 rounded-3xl bg-surface p-4 shadow-surface"
      name={`/${slug}`}
    >
      <div>
        <div className="flex items-center gap-3">
          <span className="font-medium underline-offset-4 group-data-hovered:underline">
            /{slug}
          </span>
          <span className="flex items-center gap-1 text-xs text-muted [&_svg]:size-3">
            {icon}
            {state}
          </span>
        </div>
        <p className="mt-1 truncate text-muted">{destination.replace("https://", "")}</p>
        {codes ? (
          <div className="mt-3 flex gap-1.5">
            {codes.map((code) => (
              <span
                key={code}
                className="flex h-7 items-center gap-1.5 rounded-full bg-default px-2.5 text-xs font-medium"
              >
                <Copy className="size-3" />
                {code}
              </span>
            ))}
          </div>
        ) : null}
      </div>
      <div className="flex items-center gap-1">
        <span className="mr-auto text-muted">{date}</span>
        <span className={ICON_BUTTON}>
          <TrashBin />
        </span>
        <span className={buttonVariants({ size: "sm", variant: "tertiary", className: "w-24" })}>
          <Copy />
          Copy
        </span>
      </div>
    </Target>
  );
}

type LinkPageProps = {
  page: Exclude<Page, "links">;
};

// The section that the page is scrolled to.
const SHOWN_SECTIONS = { new: 0, sharing: 1, options: 2 };

function LinkPage({ page }: LinkPageProps) {
  const { clicks } = useContext(DemoContext);
  const [scrolledBy, setScrolledBy] = useState(0);
  const sections = useRef<HTMLDivElement>(null);
  const link = page === "new" ? undefined : LINKS[0];
  const submitLabel = link ? "Save" : "Create link";
  const isChanged = clicks.includes(link ? "Title" : "Destination");

  useLayoutEffect(() => {
    const section = sections.current!.children[SHOWN_SECTIONS[page]] as HTMLElement;
    setScrolledBy(section.offsetTop);
  }, [page]);

  return (
    <>
      <TopBar
        title={
          <>
            <span className="font-normal text-muted">Links</span>
            <ChevronRight className="size-3.5 text-muted" />
            {link ? `/${link.slug}` : "New link"}
          </>
        }
        button={
          <Target
            className={`${buttonVariants({ size: "sm" })} ${isChanged ? "" : "opacity-(--disabled-opacity)"}`}
            name={submitLabel}
          >
            {submitLabel}
          </Target>
        }
      />
      <div className="home-appear min-h-0 grow overflow-hidden px-3 pt-3 lg:px-5 lg:pt-5">
        <div
          ref={sections}
          className="relative flex flex-col gap-6 transition-[translate] duration-600 motion-reduce:transition-none"
          style={{ translate: `0 -${scrolledBy}px` }}
        >
          <Section title="Link">
            <Field
              label="Address"
              prefix={`${DOMAIN}/`}
              placeholder="random"
              text={link?.slug}
              newText={NEW_LINK.slug}
            />
            <Field
              isPasted
              label="Destination"
              placeholder="example.com"
              text={link?.destination}
              newText={NEW_LINK.destination}
            />
            <Field label="Note" placeholder="Visitors do not see this" />
          </Section>
          <Section title="Sharing">
            <Option title="Share codes" description="One for each place you share this link.">
              <AddButton />
            </Option>
            {link ? (
              <div className="flex flex-col gap-1.5">
                {CODES.map((code) => (
                  <div
                    key={code}
                    className="flex items-center rounded-xl bg-fill py-1 pr-1 pl-3"
                  >
                    <span className="mr-auto">{code}</span>
                    <Target className={ICON_BUTTON} name={code}>
                      {clicks.at(-1) === code ? <Check /> : <Copy />}
                    </Target>
                    <span className={ICON_BUTTON}>
                      <Xmark />
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
            <Separator />
            <Option title="UTM links" description="The destination sees them too.">
              <AddButton />
            </Option>
          </Section>
          <Section title="Options">
            <Option title="Custom preview" description="What chat apps show for this link.">
              <Switch isOn={link !== undefined} />
            </Option>
            {link ? (
              <>
                <Field label="Title" text="Spring meetup 2026 | Example" newText={CUSTOM_TITLE} />
                <Field label="Description" text={DESCRIPTION} />
              </>
            ) : null}
            <Separator />
            <Option title="Expiry" description="Stop the link at a date and time.">
              <Switch />
            </Option>
          </Section>
        </div>
      </div>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <p className="text-base font-semibold max-lg:hidden">{title}</p>
      <div className="flex flex-col gap-4 rounded-3xl bg-surface p-4 shadow-surface">
        {children}
      </div>
    </section>
  );
}

type OptionProps = {
  title: string;
  description: string;

  // The button that changes it.
  children: ReactNode;
};

function Option({ title, description, children }: OptionProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="font-medium">{title}</p>
        <p className="text-balance text-muted">{description}</p>
      </div>
      {children}
    </div>
  );
}

function AddButton() {
  return (
    <span className={buttonVariants({ size: "sm", variant: "tertiary" })}>
      <Plus />
      Add
    </span>
  );
}

function Switch({ isOn = false }: { isOn?: boolean }) {
  return (
    <span className="switch" data-selected={isOn}>
      <span className="switch__control">
        <span className="switch__thumb" />
      </span>
    </span>
  );
}

function Separator() {
  return <div className="border-b border-separator" />;
}

type FieldProps = {
  label: string;
  prefix?: string;
  placeholder?: string;
  text?: string;

  // What the cursor enters after a click on the field.
  newText?: string;
  isPasted?: boolean;
};

function Field({ label, prefix, placeholder, text, newText, isPasted }: FieldProps) {
  const { clicks } = useContext(DemoContext);
  const isFocused = clicks.at(-1) === label;
  const shownText = clicks.includes(label) ? newText : text;

  return (
    <div>
      <p className="mb-1 font-medium">{label}</p>
      <Target
        className={`flex h-9 items-center overflow-hidden rounded-field bg-fill px-3 whitespace-nowrap ${isFocused ? "status-focused-field" : ""}`}
        name={label}
      >
        <span className="text-muted">
          {prefix}
          {shownText ? null : placeholder}
        </span>
        {shownText && isFocused ? (
          <EnteredText isPasted={isPasted}>{shownText}</EnteredText>
        ) : (
          shownText
        )}
      </Target>
    </div>
  );
}
