import { msg } from "gt-react";
import { GalleryVerticalEndIcon, PawPrintIcon } from "lucide-react";

/** The side panel tabs T3 itself does not have. */
export type OurTab = "farm" | "wall";

export const OUR_TAB_NAMES = {
  farm: msg("Cowcatbird"),
  wall: msg("Pictures and videos"),
} as const;

export const FarmTabIcon = () => <PawPrintIcon className="size-3 shrink-0" />;
export const WallTabIcon = () => <GalleryVerticalEndIcon className="size-3 shrink-0" />;

/** Our entries in the side panel's "Open a surface" list and its + menu. */
export const ourLaunchers = (onAdd: ((tab: OurTab) => void) | undefined) =>
  onAdd
    ? [
        {
          label: OUR_TAB_NAMES.farm,
          icon: PawPrintIcon,
          shortcut: "C",
          available: true,
          disabledReason: "",
          onClick: () => onAdd("farm"),
        },
        {
          label: OUR_TAB_NAMES.wall,
          icon: GalleryVerticalEndIcon,
          shortcut: "V",
          available: true,
          disabledReason: "",
          onClick: () => onAdd("wall"),
        },
      ]
    : [];
