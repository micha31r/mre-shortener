export type Page = "links" | "new" | "sharing" | "options";

type Step = {
  // The id of a scene.
  scene: string;

  // The name of the target that is clicked to get here. Without one, the step comes by
  // itself.
  click?: string;

  // What the admin page shows.
  page: Page;
  toast?: string;

  // How long the result stays before the cursor leaves for the next step.
  milliseconds: number;
};

export const SCENES = [
  { id: "shorten", label: "Shorten" },
  { id: "count", label: "Count" },
  { id: "preview", label: "Preview" },
];

export const DOMAIN = "go.example";
export const LONG_ADDRESS = "https://example.com/files/2026/summer-menu-final-v3.pdf";
export const CODES = ["poster", "newsletter", "badge"];
export const CUSTOM_TITLE = "See you on Friday";
export const DESCRIPTION = "Doors open at 6 pm.";

export const STEPS: Step[] = [
  { scene: "shorten", page: "links", milliseconds: 1200 },
  { scene: "shorten", click: "long address", page: "links", milliseconds: 350 },
  { scene: "shorten", click: "New link", page: "new", milliseconds: 250 },
  { scene: "shorten", click: "Destination", page: "new", milliseconds: 550 },
  { scene: "shorten", click: "Address", page: "new", milliseconds: 900 },
  {
    scene: "shorten",
    click: "Create link",
    page: "links",
    toast: `Copied ${DOMAIN}/menu`,
    milliseconds: 2600,
  },
  { scene: "count", click: "/meetup", page: "sharing", milliseconds: 1200 },
  { scene: "count", click: "poster", page: "sharing", milliseconds: 1700 },
  { scene: "count", click: "newsletter", page: "sharing", milliseconds: 2800 },
  { scene: "preview", page: "options", milliseconds: 1000 },
  { scene: "preview", click: "Title", page: "options", milliseconds: 1500 },
  { scene: "preview", click: "Save", page: "links", toast: "Saved", milliseconds: 500 },
  { scene: "preview", click: "message", page: "links", milliseconds: 350 },
  { scene: "preview", click: "Send", page: "links", milliseconds: 3000 },
];
