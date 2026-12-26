import {
  ChevronRight,
  CircleXmark,
  Clock,
  Lock,
  Picture,
  Plus,
  TrashBin,
} from "@gravity-ui/icons";
import { Button, EmptyState, SearchField, Skeleton, Table, toast } from "@heroui/react";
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
      {links === null && error !== null ? null : (
        <Table>
          <Table.ScrollContainer>
            <Table.Content aria-label="Links">
              <Table.Header>
                <Table.Column isRowHeader className="after:hidden">
                  {foundLinks === undefined ? "Links" : describeLinkCount(foundLinks.length)}
                </Table.Column>
                <Table.Column>
                  <span className="sr-only">Actions</span>
                </Table.Column>
              </Table.Header>
              <Table.Body
                renderEmptyState={() => (
                  <EmptyState className="py-10 text-center">
                    {links?.length === 0 ? "You have no links yet." : "No links match."}
                  </EmptyState>
                )}
              >
                {foundLinks?.map((link) => (
                  <Table.Row
                    key={link.slug}
                    className="cursor-(--cursor-interactive)"
                    href={`#links/${link.slug}`}
                    id={link.slug}
                    textValue={link.slug}
                  >
                    <Table.Cell className="w-full max-w-0 pe-0">
                      <LinkSummary link={link} />
                    </Table.Cell>
                    <Table.Cell>
                      <div className="flex items-center justify-end">
                        <CopyButton slug={link.slug} />
                        <DeleteLinkDialog
                          slug={link.slug}
                          trigger={
                            <Button
                              isIconOnly
                              aria-label={`Delete /${link.slug}`}
                              className="max-md:hidden"
                              size="sm"
                              variant="ghost"
                            >
                              <TrashBin />
                            </Button>
                          }
                          onDeleted={onChanged}
                        />
                        <ChevronRight className="ms-2 shrink-0 text-muted" />
                      </div>
                    </Table.Cell>
                  </Table.Row>
                )) ?? renderLoadingRows()}
              </Table.Body>
            </Table.Content>
          </Table.ScrollContainer>
        </Table>
      )}
    </div>
  );
}

function describeLinkCount(count: number): string {
  return count === 1 ? "1 link" : `${count} links`;
}

function LinkSummary({ link }: { link: Link }) {
  const { slug, url, note, codes = [], utms = [] } = link;
  const destination = url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-medium wrap-anywhere">/{slug}</span>
        <LinkStates link={link} />
      </div>
      {note ? <p className="truncate">{note}</p> : null}
      <p className="truncate text-muted">{destination}</p>
      {codes.length + utms.length === 0 ? null : (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {codes.map((code) => (
            <CopyButton key={code} isLabelled label={code} parameters={{ code }} slug={slug} />
          ))}
          {utms.map((tags) => (
            <CopyButton
              key={describeUtmTags(tags)}
              isLabelled
              label={describeUtmTags(tags)}
              parameters={buildUtmParameters(tags)}
              slug={slug}
            />
          ))}
        </div>
      )}
    </div>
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

function renderLoadingRows() {
  return [1, 2, 3].map((row) => (
    <Table.Row key={row} id={`loading_${row}`}>
      <Table.Cell className="w-full">
        <Skeleton className="my-0.5 h-4 w-24 rounded-full" />
        <Skeleton className="mt-2 mb-0.5 h-4 w-48 rounded-full" />
      </Table.Cell>
      <Table.Cell>{null}</Table.Cell>
    </Table.Row>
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
