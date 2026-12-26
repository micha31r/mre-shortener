import { Plus, Xmark } from "@gravity-ui/icons";
import { Button } from "@heroui/react";
import { FormDialog, FormTextField, SettingsRow, readField } from "mre-core/ui";
import type { ReactNode } from "react";

import type { Link, UtmTags } from "../../../server/links";
import { normalizeCode } from "../../../server/sources";
import { CopyButton } from "./copy_button";
import { buildUtmParameters, describeUtmTags } from "./copy_link";
import { EXACT_TEXT } from "./exact_text";


type ShareCodesProps = {
  // Null for a link that is not saved yet, so there is nothing to copy.
  link: Link | null;
  codes: string[];
  onChange: (codes: string[]) => void;
};

export function ShareCodes({ link, codes, onChange }: ShareCodesProps) {
  return (
    <SharedLinks
      title="Share codes"
      description="One for each place you share this link, to count them apart."
      link={link}
      items={codes.map((code) => ({
        label: code,
        parameters: { code },
        onRemove: () => onChange(codes.filter((other) => other !== code)),
      }))}
    >
      <FormDialog
        trigger={<AddButton label="Add a share code" />}
        title="New share code"
        submitLabel="Add"
        onSubmit={async (fields) => {
          const code = normalizeCode(readField(fields, "code"));

          if (code === "") {
            throw new Error("Use letters and numbers.");
          }

          onChange([...new Set([...codes, code])]);
        }}
      >
        <FormTextField {...EXACT_TEXT} autoFocus label="Code" name="code" placeholder="poster" />
      </FormDialog>
    </SharedLinks>
  );
}

type UtmLinksProps = {
  link: Link | null;
  utms: UtmTags[];
  onChange: (utms: UtmTags[]) => void;
};

export function UtmLinks({ link, utms, onChange }: UtmLinksProps) {
  return (
    <SharedLinks
      title="UTM links"
      description="Like share codes, but the destination sees them too."
      link={link}
      items={utms.map((tags) => ({
        label: describeUtmTags(tags),
        parameters: buildUtmParameters(tags),
        onRemove: () => onChange(utms.filter((other) => other !== tags)),
      }))}
    >
      <FormDialog
        trigger={<AddButton label="Add a UTM link" />}
        title="New UTM link"
        submitLabel="Add"
        onSubmit={async (fields) => {
          const tags = {
            source: readField(fields, "source").trim(),
            medium: readField(fields, "medium").trim() || undefined,
            campaign: readField(fields, "campaign").trim() || undefined,
            content: readField(fields, "content").trim() || undefined,
          };
          const isNew = utms.every((other) => describeUtmTags(other) !== describeUtmTags(tags));
          onChange(isNew ? [...utms, tags] : utms);
        }}
      >
        <FormTextField
          {...EXACT_TEXT}
          autoFocus
          label="Source"
          name="source"
          placeholder="linkedin"
        />
        <FormTextField
          {...EXACT_TEXT}
          isRequired={false}
          label="Medium"
          name="medium"
          placeholder="social"
        />
        <FormTextField
          {...EXACT_TEXT}
          isRequired={false}
          label="Campaign"
          name="campaign"
          placeholder="launch"
        />
        <FormTextField
          {...EXACT_TEXT}
          isRequired={false}
          label="Content"
          name="content"
          placeholder="bio"
        />
      </FormDialog>
    </SharedLinks>
  );
}

function AddButton({ label }: { label: string }) {
  return (
    <Button aria-label={label} size="sm" variant="tertiary">
      <Plus />
      Add
    </Button>
  );
}

type SharedLinksProps = {
  title: string;
  description: string;
  link: Link | null;
  items: {
    label: string;

    // What is added to the link when it is copied.
    parameters: Record<string, string>;
    onRemove: () => void;
  }[];

  // The button that adds one.
  children: ReactNode;
};

function SharedLinks({ title, description, link, items, children }: SharedLinksProps) {
  return (
    <div className="flex flex-col gap-3">
      <SettingsRow title={title} description={description}>
        {children}
      </SettingsRow>
      {items.length === 0 ? null : (
        <ul className="flex flex-col gap-1.5">
          {items.map(({ label, parameters, onRemove }) => (
            <li
              key={label}
              className="flex items-center rounded-xl bg-fill py-1 ps-3 pe-1 text-sm"
            >
              <span className="me-auto truncate">{label}</span>
              {link === null ? null : (
                <CopyButton label={label} parameters={parameters} slug={link.slug} />
              )}
              <Button
                isIconOnly
                aria-label={`Remove ${label}`}
                size="sm"
                variant="ghost"
                onPress={onRemove}
              >
                <Xmark />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
