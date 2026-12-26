import { Check, Copy } from "@gravity-ui/icons";
import { Button } from "@heroui/react";
import { useEffect, useState } from "react";

import { copyLink } from "./copy_link";


const COPIED_MILLISECONDS = 2000;

const LOOKS = {
  icon: "",
  label: "h-7 max-w-full gap-1.5 px-2.5 text-xs [&_svg]:size-3",

  // Wide enough for "Copied" too, so that nothing beside it moves.
  copy: "w-24",
};

type CopyButtonProps = {
  slug: string;

  // A share code or UTM tags, and how they are called.
  parameters?: Record<string, string>;
  label?: string;

  // An icon, a small button with the label, or a button that says Copy.
  look?: keyof typeof LOOKS;
};

export function CopyButton({ slug, parameters, label, look = "icon" }: CopyButtonProps) {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) {
      return;
    }

    const timer = setTimeout(() => setIsCopied(false), COPIED_MILLISECONDS);

    return () => clearTimeout(timer);
  }, [isCopied]);

  const action = label === undefined ? `Copy /${slug}` : `Copy /${slug} for ${label}`;
  const shownText = look === "label" ? label : isCopied ? "Copied" : "Copy";

  return (
    <Button
      aria-label={isCopied ? "Copied" : action}
      className={LOOKS[look]}
      isIconOnly={look === "icon"}
      size="sm"
      variant={look === "icon" ? "ghost" : "tertiary"}
      onPress={async () => setIsCopied(await copyLink(slug, parameters))}
    >
      {isCopied ? <Check /> : <Copy />}
      {look === "icon" ? null : <span className="truncate">{shownText}</span>}
    </Button>
  );
}
