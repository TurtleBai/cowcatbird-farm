import { create } from "zustand";
import { persist } from "zustand/middleware";

import { randomUUID } from "../lib/utils";
import { onThisComputer } from "./savedState";

export interface OwnButton {
  readonly id: string;
  /** What the button says. */
  readonly name: string;
  /** What it sends. */
  readonly message: string;
  /** The only project it shows in; null shows it in every chat. */
  readonly project: string | null;
}

export const STARTERS: ReadonlyArray<OwnButton> = [
  {
    id: "improve",
    name: "Keep improving",
    message:
      // oxlint-disable-next-line t3code/no-untranslated-copy -- sent to the agent, and yours to change
      "Keep improving it. Pick what would help the most, do it, test it, and show me what changed.",
    project: null,
  },
  {
    id: "pictures",
    name: "Show me pictures",
    // oxlint-disable-next-line t3code/no-untranslated-copy -- sent to the agent, and yours to change
    message: "Show me pictures of how it looks right now.",
    project: null,
  },
  {
    id: "left",
    name: "What's left?",
    // oxlint-disable-next-line t3code/no-untranslated-copy -- sent to the agent, and yours to change
    message: "What's left to do? Just a short list, most important first.",
    project: null,
  },
  {
    id: "update",
    name: "Update Mac + GitHub",
    message:
      // oxlint-disable-next-line t3code/no-untranslated-copy -- sent to the agent, and yours to change
      "Put the latest version on GitHub and update the Mac too, then check that both really have it.",
    project: null,
  },
];

/** The buttons of a chat: the ones for everywhere and the ones of its own project. */
export const buttonsFor = (
  buttons: ReadonlyArray<OwnButton>,
  project: string | null,
): ReadonlyArray<OwnButton> =>
  buttons.filter((button) => button.project === null || button.project === project);

/** What the row shows: a button without a name or a message is not finished yet. */
export const isReady = (button: OwnButton): boolean =>
  button.name.trim() !== "" && button.message.trim() !== "";

const isOwnButton = (value: unknown): value is OwnButton => {
  const button = value as OwnButton | null;
  return (
    typeof button === "object" &&
    button !== null &&
    typeof button.id === "string" &&
    typeof button.name === "string" &&
    typeof button.message === "string" &&
    (button.project === null || typeof button.project === "string")
  );
};

/** The saved buttons, or null when nothing was saved and the starters should show. */
export function readButtons(saved: unknown): ReadonlyArray<OwnButton> | null {
  const buttons = (saved as { buttons?: unknown } | null | undefined)?.buttons;
  return Array.isArray(buttons) ? buttons.filter(isOwnButton) : null;
}

export const useOwnButtons = create<{ readonly buttons: ReadonlyArray<OwnButton> }>()(
  persist(() => ({ buttons: STARTERS }), {
    name: "cowcatbird:own-buttons",
    storage: onThisComputer(),
    merge: (saved, current) => ({ buttons: readButtons(saved) ?? current.buttons }),
  }),
);

const edit = (next: (buttons: ReadonlyArray<OwnButton>) => ReadonlyArray<OwnButton>) =>
  useOwnButtons.setState((state) => ({ buttons: next(state.buttons) }));

export const addButton = (): string => {
  const id = randomUUID();
  edit((buttons) => [...buttons, { id, name: "", message: "", project: null }]);
  return id;
};

export const changeButton = (id: string, change: Partial<Omit<OwnButton, "id">>) =>
  edit((buttons) =>
    buttons.map((button) => (button.id === id ? { ...button, ...change } : button)),
  );

export const removeButton = (id: string) =>
  edit((buttons) => buttons.filter((button) => button.id !== id));

/** Drops the ones left completely empty. */
export const tidyButtons = () =>
  edit((buttons) =>
    buttons.filter((button) => button.name.trim() !== "" || button.message.trim() !== ""),
  );
