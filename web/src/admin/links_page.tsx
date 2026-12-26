import {
  CircleXmark,
  Clock,
  Lock,
  Picture,
  Plus,
  TrashBin,
} from "@gravity-ui/icons";
import { Button, Card, EmptyState, SearchField, Skeleton, toast } from "@heroui/react";
import { ErrorAlert, FormDialog, PageHeader, openPageHash } from "mre-core/ui";
import type { ReactNode } from "react";

import type { Link } from "../../../server/links";
import { deleteLink } from "./admin_api";
import { CopyButton } from "./copy_button";
import { buildUtmParameters, describeUtmTags } from "./copy_link";


type LinksPageProps = {
  // Null while they load.
  links: Link[] | null;
  error: unknown;
  search: string;
  onSearch: (search: string) => void;
  onChanged: () => Promise<void>;
};

export function LinksPage({ links, error, search, onSearch, onChanged }: LinksPageProps) {
  const searchedText = search.trim().toLowerCase();
  const foundLinks = links?.filter(({ slug, url, note = "" }) =>
    [slug, url, note].some((text) => text.toLowerCase().includes(searchedText)),
  );

  function renderLinks() {
    if (foundLinks === undefined) {
      return <LoadingCards />;
    }

    if (foundLinks.length === 0) {
      return (
        <EmptyState className="py-10 text-center">
          {links?.length === 0 ? "You have no links yet." : "No links match."}
        </EmptyState>
      );
    }

    return (
      <>
        <p className="text-sm text-muted">
          {foundLinks.length === 1 ? "1 link" : `${foundLinks.length} links`}
        </p>
        <ul aria-label="Links" className="flex flex-col gap-3">
          {foundLinks.map((link) => (
            <li key={link.slug}>
              <LinkCard link={link} onDeleted={onChanged} />
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Links">
        <Button size="sm" onPress={() => openPageHash("new")}>
          <Plus />
          New link
        </Button>
      </PageHeader>
      <SearchField
        fullWidth
        aria-label="Search links"
        value={search}
        variant="secondary"
        onChange={onSearch}
      >
        <SearchField.Group>
          <SearchField.SearchIcon />
          <SearchField.Input placeholder="Search" />
          <SearchField.ClearButton />
        </SearchField.Group>
      </SearchField>
      <ErrorAlert error={error} />
      {links === null && error !== null ? null : renderLinks()}
    </div>
  );
}

type LinkCardProps = {
  link: Link;
  onDeleted: () => Promise<void>;
};

function LinkCard({ link, onDeleted }: LinkCardProps) {
  const { slug, url, note, codes = [], utms = [], createdAt } = link;
  const destination = url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

  return (
    <Card>
      <Card.Content>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {/* The whole card opens the link, except for its buttons. */}
          <a
            className="font-medium wrap-anywhere underline-offset-4 outline-none after:absolute after:inset-0 after:rounded-3xl hover:underline focus-visible:after:status-focused"
            href={`#links/${slug}`}
          >
            /{slug}
          </a>
          <LinkStates link={link} />
        </div>
        {note ? <p className="wrap-anywhere">{note}</p> : null}
        <p className="truncate text-muted">{destination}</p>
        {codes.length + utms.length === 0 ? null : (
          <div className="z-1 mt-2 flex flex-wrap gap-1.5 self-start">
            {codes.map((code) => (
              <CopyButton key={code} label={code} look="label" parameters={{ code }} slug={slug} />
            ))}
            {utms.map((tags) => (
              <CopyButton
                key={describeUtmTags(tags)}
                label={describeUtmTags(tags)}
                look="label"
                parameters={buildUtmParameters(tags)}
                slug={slug}
              />
            ))}
          </div>
        )}
      </Card.Content>
      <Card.Footer className="justify-between">
        <time className="text-sm text-muted" dateTime={new Date(createdAt).toISOString()}>
          {formatDate(createdAt)}
        </time>
        <div className="z-1 flex gap-1">
          <DeleteLinkDialog
            slug={slug}
            trigger={
              <Button isIconOnly aria-label={`Delete /${slug}`} size="sm" variant="ghost">
                <TrashBin />
              </Button>
            }
            onDeleted={onDeleted}
          />
          <CopyButton look="copy" slug={slug} />
        </div>
      </Card.Footer>
    </Card>
  );
}

function LinkStates({ link }: { link: Link }) {
  const isExpired = link.expiresAt !== undefined && link.expiresAt <= Date.now();

  return (
    <>
      {link.hasPassword ? <LinkState icon={<Lock />}>Password</LinkState> : null}
      {link.preview === undefined ? null : <LinkState icon={<Picture />}>Preview</LinkState>}
      {isExpired ? <LinkState icon={<CircleXmark />}>Expired</LinkState> : null}
      {link.expiresAt === undefined || isExpired ? null : (
        <LinkState icon={<Clock />}>{`Until ${formatDate(link.expiresAt)}`}</LinkState>
      )}
    </>
  );
}

function LinkState({ icon, children }: { icon: ReactNode; children: string }) {
  return (
    <span className="flex items-center gap-1 text-xs whitespace-nowrap text-muted [&_svg]:size-3">
      {icon}
      {children}
    </span>
  );
}

function formatDate(milliseconds: number): string {
  return new Date(milliseconds).toLocaleDateString(undefined, { dateStyle: "medium" });
}

function LoadingCards() {
  return [1, 2, 3].map((card) => (
    <Card key={card}>
      <Skeleton className="my-0.5 h-4 w-24 rounded-full" />
      <Skeleton className="h-4 w-48 max-w-full rounded-full" />
      <Skeleton className="mt-3 h-4 w-20 rounded-full" />
    </Card>
  ));
}

type DeleteLinkDialogProps = {
  slug: string;
  trigger: ReactNode;
  onDeleted: () => Promise<void>;
};

export function DeleteLinkDialog({ slug, trigger, onDeleted }: DeleteLinkDialogProps) {
  return (
    <FormDialog
      trigger={trigger}
      title={`Delete /${slug}?`}
      description="It stops working wherever you shared it."
      submitLabel="Delete"
      submitVariant="danger"
      onSubmit={async () => {
        await deleteLink(slug);
        toast(`Deleted /${slug}`);
        await onDeleted();
      }}
    />
  );
}
