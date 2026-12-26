import { Check, Copy } from "@gravity-ui/icons";
import { Button } from "@heroui/react";
import { useEffect, useState } from "react";

import { copyLink } from "./copy_link";


const COPIED_MILLISECONDS = 2000;

type CopyButtonProps = {
  slug: string;

  // A share code or UTM tags, and how they are called.
  parameters?: Record<string, string>;
  label?: string;

  // Shows the label on the button, not only the icon.
  isLabelled?: boolean;
};

export function CopyButton({ slug, parameters, label, isLabelled = false }: CopyButtonProps) {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) {
      return;
    }

    const timer = setTimeout(() => setIsCopied(false), COPIED_MILLISECONDS);

    return () => clearTimeout(timer);
  }, [isCopied]);

  const action = label === undefined ? `Copy /${slug}` : `Copy /${slug} for ${label}`;

  return (
    <Button
      aria-label={isCopied ? "Copied" : action}
      className={isLabelled ? "h-7 max-w-full gap-1.5 px-2.5 text-xs [&_svg]:size-3" : ""}
      isIconOnly={!isLabelled}
      size="sm"
      variant={isLabelled ? "tertiary" : "ghost"}
      onPress={async () => setIsCopied(await copyLink(slug, parameters))}
    >
      {isCopied ? <Check /> : <Copy />}
      {isLabelled ? <span className="truncate">{label}</span> : null}
    </Button>
  );
}
