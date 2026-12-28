import { selectProjectGroupingSettings } from "@t3tools/client-runtime/state/project-grouping";
import type { EnvironmentProject } from "@t3tools/client-runtime/state/shell";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

import { ProjectFavicon } from "../components/ProjectFavicon";
import { useClientSettings } from "../hooks/useSettings";
import { useStableCallback } from "../hooks/useStableCallback";
import { useProjects } from "../state/entities";
import { useProjectIconFallbacks } from "../state/projects";
import { agentId } from "./farmState";
import { iconPicture } from "./iconPicture";

export interface FarmIcons {
  /** Image addresses by project, see `agentId`. */
  readonly icons: Readonly<Record<string, string>>;
  /** T3's background, which the icons are drawn for. */
  readonly tile: string;
}

const SETTLE_MS = 100;

/**
 * T3's own project icons as pictures for the farm. T3 draws them out of sight, so an icon the user
 * picked, one found in the project and the lettered stand-in all match the sidebar.
 */
export function ProjectIcons({ onChange }: { readonly onChange: (icons: FarmIcons) => void }) {
  const projects = useProjects();
  const drawn = useRef<HTMLDivElement>(null);
  const report = useStableCallback(onChange);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- reads the drawn icons back whenever T3 redraws one or changes theme
  useEffect(() => {
    const host = drawn.current;
    if (!host) return;
    let last = "";
    let timer: ReturnType<typeof setTimeout> | undefined;
    const read = () => {
      timer = undefined;
      const icons: Record<string, string> = {};
      for (const each of host.querySelectorAll<HTMLElement>("[data-project]")) {
        const url = iconPicture(each);
        if (url) icons[each.dataset.project ?? ""] = url;
      }
      const next = { icons, tile: getComputedStyle(document.body).backgroundColor };
      const text = JSON.stringify(next);
      if (text === last) return;
      last = text;
      report(next);
    };
    const queue = () => {
      timer ??= setTimeout(read, SETTLE_MS);
    };
    const observer = new MutationObserver(queue);
    observer.observe(host, { childList: true, subtree: true, attributes: true });
    observer.observe(document.documentElement, { attributes: true });
    read();
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [report]);

  return createPortal(
    <div ref={drawn} hidden>
      {projects.map((project) => (
        <DrawnIcon key={agentId(project.environmentId, project.id)} project={project} />
      ))}
    </div>,
    document.body,
  );
}

function DrawnIcon({ project }: { readonly project: EnvironmentProject }) {
  const fallbacks = useProjectIconFallbacks(
    project,
    useClientSettings(selectProjectGroupingSettings),
  );
  return (
    <span data-project={agentId(project.environmentId, project.id)}>
      <ProjectFavicon project={project} fallbackProjects={fallbacks} />
    </span>
  );
}
