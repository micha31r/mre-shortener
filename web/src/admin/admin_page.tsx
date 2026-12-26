import { Link as LinkIcon } from "@gravity-ui/icons";
import { AppShell } from "mre-core/auth";
import { useAction, usePageHash } from "mre-core/ui";
import { useEffect, useState } from "react";

import type { Link } from "../../../server/links";
import { listLinks } from "./admin_api";
import { LinkPage } from "./link_page";
import { LinksPage } from "./links_page";


const REFRESH_MILLISECONDS = 10_000;

export function AdminPage() {
  const [links, setLinks] = useState<Link[] | null>(null);
  const [search, setSearch] = useState("");
  const { error, run } = useAction();
  const pageHash = decodeURIComponent(usePageHash());

  function loadLinks() {
    return run(async () => setLinks(await listLinks()));
  }

  useEffect(() => {
    loadLinks();
  }, []);

  useEffect(() => {
    // Shows what was changed in another window, and tries again after a failure later.
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        listLinks().then(setLinks).catch(() => {});
      }
    }, REFRESH_MILLISECONDS);

    return () => clearInterval(timer);
  }, []);

  function renderLinks() {
    const openSlug = pageHash.startsWith("links/") ? pageHash.slice("links/".length) : null;
    const openLink = links?.find((link) => link.slug === openSlug);

    if (pageHash === "new" || openLink !== undefined) {
      return <LinkPage key={pageHash} link={openLink ?? null} onChanged={loadLinks} />;
    }

    return (
      <LinksPage
        links={links}
        error={error}
        search={search}
        onSearch={setSearch}
        onChanged={loadLinks}
      />
    );
  }

  return (
    <AppShell
      sections={[{ id: "links", label: "Links", icon: <LinkIcon />, content: renderLinks() }]}
      canDeleteAccount={false}
    />
  );
}
