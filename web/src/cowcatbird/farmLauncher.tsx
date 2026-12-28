import { msg } from "gt-react";
import { PawPrintIcon } from "lucide-react";

export const FarmTabIcon = () => <PawPrintIcon className="size-3 shrink-0" />;

/** The farm's entry in the side panel's "Open a surface" list and its + menu. */
export const farmLauncher = (onClick: (() => void) | undefined) =>
  onClick
    ? [
        {
          label: msg("Cowcatbird"),
          icon: PawPrintIcon,
          shortcut: "C",
          available: true,
          disabledReason: "",
          onClick,
        },
      ]
    : [];
