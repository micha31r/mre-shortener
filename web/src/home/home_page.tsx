import { HomeFeature, HomeLayout, HomeList, LinkButton, TypedText } from "mre-core/ui";

import { HomeDemo } from "./home_demo";


const ADMIN_PATH = "/admin";
const REPOSITORY_URL = "https://github.com/micha31r/mre-shortener";

// Set by vite.config.ts from the setting SIGN_UP.
const isSignUpOpen: boolean = import.meta.env.IS_SIGN_UP_OPEN;

const UTM_LINK = `go.example/launch
  ?utm_source=newsletter
  &utm_medium=email
  &utm_campaign=spring
  &utm_content=button`;

const SOURCES = [
  { visit: "?code=poster", source: "poster" },
  { visit: "?utm_source=ig", source: "Instagram" },
  { visit: "google.com", source: "Google search" },
  { visit: "The TikTok app", source: "TikTok" },
];

const LINK_CHOICES = [
  { label: "With an expiry", text: "Stops on the day you set" },
  { label: "With a password", text: "Asks before it opens" },
  { label: "With neither", text: "Works until you delete it" },
];

export function HomePage() {
  return (
    <HomeLayout
      appName="Shortener"
      repositoryUrl={REPOSITORY_URL}
      logInHref={isSignUpOpen ? `${ADMIN_PATH}/login` : undefined}
      title={
        <>
          Short links you <span className="inline-block">can keep track of</span>
        </>
      }
      description="See which post, poster or email each visitor came from."
      actions={
        <LinkButton
          href={isSignUpOpen ? ADMIN_PATH : `${REPOSITORY_URL}#deploy-your-own`}
          size="lg"
        >
          {isSignUpOpen ? "Shorten a link" : "Deploy your own"}
        </LinkButton>
      }
      demo={<HomeDemo />}
      featuresTitle="What your links can do"
      features={
        <>
          <HomeFeature
            title="UTM links, ready to copy."
            description="Save the tags once, and copy them with the link."
          >
            <pre className="overflow-x-auto rounded-2xl bg-neutral-900 px-5 py-4 font-mono text-sm leading-relaxed tracking-normal text-neutral-100 sm:px-7 sm:py-5 dark:bg-black/40">
              <TypedText delay={300}>{UTM_LINK}</TypedText>
            </pre>
          </HomeFeature>
          <HomeFeature
            title="Every source has a name."
            description="Codes, tags, sites and apps, counted in Telemetry."
          >
            <ul className="rounded-2xl bg-surface px-5 py-2 shadow-lg shadow-black/5 sm:px-7 sm:py-3 dark:bg-default">
              {SOURCES.map(({ visit, source }, index) => (
                <li
                  key={visit}
                  className="home-appear flex justify-between gap-4 py-2"
                  style={{ animationDelay: `${300 + index * 500}ms` }}
                >
                  {visit}
                  <span className="text-muted">{source}</span>
                </li>
              ))}
            </ul>
          </HomeFeature>
          <HomeFeature
            isWide
            title="Open as long as you like."
            description="Decide for every link."
          >
            <HomeList rows={LINK_CHOICES} />
          </HomeFeature>
        </>
      }
      closing={"Share your first\u00a0link"}
    />
  );
}
