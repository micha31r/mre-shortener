/**
 * For fields with an address, a code or a password, which phones and browsers must not
 * change or suggest.
 */
export const EXACT_TEXT = {
  autoCapitalize: "none",
  autoComplete: "off",
  spellCheck: "false",
} as const;
