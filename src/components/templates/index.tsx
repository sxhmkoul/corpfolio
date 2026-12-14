import type { TemplateKey } from "@/lib/profile/schema";
import { newsreader, plexCondensed, syne } from "@/lib/fonts";
import { LedgerTemplate } from "./ledger";
import { MinimalTemplate } from "./minimal";
import { StudioTemplate } from "./studio";
import type { TemplateProps } from "./types";

const TEMPLATES = {
  minimal: MinimalTemplate,
  studio: StudioTemplate,
  ledger: LedgerTemplate,
} satisfies Record<TemplateKey, (p: TemplateProps) => React.ReactNode>;

const FONT_VARS = `${newsreader.variable} ${syne.variable} ${plexCondensed.variable}`;

export function ProfileTemplate({ template, ...props }: TemplateProps & { template: TemplateKey }) {
  const Template = TEMPLATES[template] ?? MinimalTemplate;
  return (
    // Owner-typed text can hold long unbroken strings (emails, URLs): let them wrap
    // instead of pushing the page sideways on a phone.
    <div className={`${FONT_VARS} [overflow-wrap:anywhere]`}>
      <Template {...props} />
    </div>
  );
}

export type { TemplateProps } from "./types";
