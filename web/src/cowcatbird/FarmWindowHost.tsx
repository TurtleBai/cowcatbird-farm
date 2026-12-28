import { useEffect } from "react";
import { createPortal } from "react-dom";

import { WorkspacePageHeader } from "../components/WorkspacePageHeader";
import { isElectron } from "../env";
import { CowcatbirdMark } from "./CowcatbirdMark";
import { prepareFarm } from "./farmHost";
import { FarmWindowFrame } from "./FarmPage";
import { closeFarmWindow, useFarmWindow } from "./farmWindow";

// T3 loads this file first thing, long before it knows what to show.
prepareFarm();

/** Draws the farm into its own window while that is open. */
export function FarmWindowHost() {
  const current = useFarmWindow((state) => state.current);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- closes the native window when the app shell that draws it unmounts
  useEffect(() => closeFarmWindow, []);
  if (!current) return null;
  return createPortal(
    <div
      className="bg-background text-foreground"
      style={{ display: "flex", flexDirection: "column", height: "100dvh" }}
    >
      {isElectron ? (
        <WorkspacePageHeader electron>
          <CowcatbirdMark />
        </WorkspacePageHeader>
      ) : null}
      <FarmWindowFrame />
    </div>,
    current.root,
  );
}
