import { TrashBin } from "@gravity-ui/icons";
import {
  Button,
  FieldError,
  InputGroup,
  Label,
  Separator,
  Switch,
  TextField,
  toast,
} from "@heroui/react";
import {
  ErrorAlert,
  FormTextField,
  PageHeader,
  ParentLink,
  SettingsSection,
  openPageHash,
  useFormSubmit,
} from "mre-core/ui";
import { useState } from "react";
import type { ReactNode } from "react";

import type { Link, LinkInput } from "../../../server/links";
import { changeLink, createLink } from "./admin_api";
import { CopyButton } from "./copy_button";
import { copyLink } from "./copy_link";
import { EXACT_TEXT } from "./exact_text";
import { DeleteLinkDialog } from "./links_page";
import { PreviewFields } from "./preview_fields";
import { ShareCodes, UtmLinks } from "./shared_links";


const FORM_ID = "link";
const DEFAULT_EXPIRY_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;

type LinkPageProps = {
  // Null for a new link.
  link: Link | null;
  onChanged: () => Promise<void>;
};

export function LinkPage({ link, onChanged }: LinkPageProps) {
  const [savedInput] = useState<LinkInput>(() => link ?? { slug: "", url: "", hasPassword: false });
  const [input, setInput] = useState(savedInput);

  // Null for a link that does not expire.
  const [savedExpiry] = useState(() => toLocalDateTime(link?.expiresAt));
  const [expiry, setExpiry] = useState(savedExpiry);

  const isChanged =
    expiry !== savedExpiry || JSON.stringify(input) !== JSON.stringify(savedInput);

  const { isPending, error, handleSubmit } = useFormSubmit(async () => {
    const newInput = {
      ...input,
      expiresAt: expiry === null ? undefined : new Date(expiry).getTime(),
    };

    if (link === null) {
      const { slug } = await createLink(newInput);
      const isCopied = await copyLink(slug);
      toast(isCopied ? `Copied ${location.host}/${slug}` : "Link created");
    } else {
      await changeLink(link.slug, newInput);
      toast("Saved");
    }

    await onChanged();
    openPageHash("links");
  });

  function change(changes: Partial<LinkInput>) {
    setInput({ ...input, ...changes });
  }

  function turnExpiry(isOn: boolean) {
    const defaultExpiry = toLocalDateTime(Date.now() + DEFAULT_EXPIRY_MILLISECONDS);
    setExpiry(isOn ? (savedExpiry ?? defaultExpiry) : null);
  }

  return (
    <form className="flex flex-col gap-8" id={FORM_ID} onSubmit={handleSubmit}>
      <PageHeader
        title={link === null ? "New link" : `/${link.slug}`}
        parent={<ParentLink hash="links">Links</ParentLink>}
      >
        {link === null ? null : (
          <DeleteLinkDialog
            slug={link.slug}
            trigger={
              <Button isIconOnly aria-label="Delete link" size="sm" variant="ghost">
                <TrashBin />
              </Button>
            }
            onDeleted={async () => {
              await onChanged();
              openPageHash("links");
            }}
          />
        )}
        <Button
          form={FORM_ID}
          isDisabled={!isChanged}
          isPending={isPending}
          size="sm"
          type="submit"
        >
          {link === null ? "Create link" : "Save"}
        </Button>
      </PageHeader>
      <ErrorAlert error={error} />
      <SettingsSection title="Link">
        <AddressField link={link} value={input.slug} onChange={(slug) => change({ slug })} />
        <FormTextField
          {...EXACT_TEXT}
          inputMode="url"
          label="Destination"
          placeholder="example.com"
          value={input.url}
          onChange={(url) => change({ url })}
        />
        <FormTextField
          isRequired={false}
          label="Note"
          maxLength={200}
          placeholder="Visitors do not see this"
          value={input.note ?? ""}
          onChange={(note) => change({ note })}
        />
      </SettingsSection>
      <SettingsSection title="Sharing">
        <ShareCodes
          link={link}
          codes={input.codes ?? []}
          onChange={(codes) => change({ codes })}
        />
        <Separator />
        <UtmLinks link={link} utms={input.utms ?? []} onChange={(utms) => change({ utms })} />
      </SettingsSection>
      <SettingsSection title="Options">
        <Option
          title="Custom preview"
          description="What chat apps show for this link."
          isOn={input.preview !== undefined}
          onChange={(isOn) => change({ preview: isOn ? (savedInput.preview ?? {}) : undefined })}
        >
          <PreviewFields
            preview={input.preview ?? {}}
            url={input.url}
            isProtected={input.hasPassword}
            onChange={(preview) => change({ preview })}
          />
        </Option>
        <Separator />
        <Option
          title="Expiry"
          description="Stop the link at a date and time."
          isOn={expiry !== null}
          onChange={turnExpiry}
        >
          <FormTextField
            aria-label="Expiry"
            type="datetime-local"
            value={expiry ?? ""}
            onChange={setExpiry}
          />
        </Option>
        <Separator />
        <Option
          title="Password"
          description="Ask for it before the link opens."
          isOn={input.hasPassword}
          onChange={(hasPassword) => change({ hasPassword, password: undefined })}
        >
          <FormTextField
            {...EXACT_TEXT}
            isRequired={!link?.hasPassword}
            aria-label="Password"
            placeholder={link?.hasPassword ? "Unchanged" : "Password"}
            value={input.password ?? ""}
            onChange={(password) => change({ password: password || undefined })}
          />
        </Option>
      </SettingsSection>
    </form>
  );
}

type AddressFieldProps = {
  link: Link | null;
  value: string;
  onChange: (value: string) => void;
};

function AddressField({ link, value, onChange }: AddressFieldProps) {
  return (
    <TextField
      autoComplete="off"
      isRequired={link !== null}
      spellCheck="false"
      value={value}
      onChange={onChange}
    >
      <Label className="after:content-none">Address</Label>
      <InputGroup variant="secondary">
        <InputGroup.Prefix className="pe-0 text-base sm:text-sm">
          {location.host}/
        </InputGroup.Prefix>
        <InputGroup.Input
          autoCapitalize="none"
          className="ps-0.5"
          placeholder={link === null ? "random" : undefined}
        />
        {link === null ? null : (
          <InputGroup.Suffix className="pe-1">
            <CopyButton slug={link.slug} />
          </InputGroup.Suffix>
        )}
      </InputGroup>
      <FieldError />
    </TextField>
  );
}

type OptionProps = {
  title: string;
  description: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;

  // The fields that show while the option is on.
  children: ReactNode;
};

function Option({ title, description, isOn, onChange, children }: OptionProps) {
  return (
    <div className="flex flex-col gap-4">
      <Switch isSelected={isOn} onChange={onChange}>
        <Switch.Content className="w-full justify-between gap-4">
          <span className="min-w-0">
            {title}
            <span className="block font-normal text-pretty text-muted">{description}</span>
          </span>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
        </Switch.Content>
      </Switch>
      {isOn ? children : null}
    </div>
  );
}

/**
 * Returns the value of a datetime-local field, which is in the browser's time zone.
 */
function toLocalDateTime(milliseconds: number | undefined): string | null {
  if (milliseconds === undefined) {
    return null;
  }

  const offsetMilliseconds = new Date(milliseconds).getTimezoneOffset() * 60 * 1000;
  const localDate = new Date(milliseconds - offsetMilliseconds);
  return localDate.toISOString().slice(0, "2026-01-31T09:30".length);
}
