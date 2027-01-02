import type { ReactNode } from "react";

import { toastManager } from "../components/ui/toast";
import { stackedThreadToast } from "../components/ui/toastHelpers";

const waiting = new Set<string>();

/** Whether something in the corner still waits for an answer. */
export const isCornerQuestionOpen = () => waiting.size > 0;

/**
 * Asks in the corner instead of over the whole window, so you can keep working until you answer.
 * It never takes the keyboard: Enter in a message must not say yes. Closing it says no.
 */
export function askInCorner({
  question,
  text,
  details,
  yes,
  no,
  signal,
}: {
  readonly question: string;
  /** What you say yes to, in full view. */
  readonly text?: string | undefined;
  /** Behind "Show details". */
  readonly details?: string | undefined;
  readonly yes: ReactNode;
  readonly no: ReactNode;
  /** Takes the question back when whoever asked is gone. */
  readonly signal: AbortSignal;
}): Promise<boolean> {
  if (signal.aborted) return Promise.resolve(false);
  return new Promise((resolve) => {
    const close = () => toastManager.close(id);
    const answer = (allowed: boolean) => {
      waiting.delete(id);
      signal.removeEventListener("abort", close);
      resolve(allowed);
    };
    const id = toastManager.add({
      ...stackedThreadToast({
        type: "info",
        title: question,
        ...(text === undefined
          ? {}
          : {
              description: (
                <span className="block max-h-40 overflow-y-auto overscroll-contain wrap-anywhere whitespace-pre-wrap select-text">
                  {text}
                </span>
              ),
            }),
        timeout: 0,
        actionProps: {
          children: yes,
          onClick: () => {
            answer(true);
            close();
          },
        },
        data: {
          secondaryActionProps: { children: no, onClick: close },
          ...(details === undefined
            ? {}
            : {
                expandableContent: (
                  <p className="text-xs wrap-anywhere whitespace-pre-wrap text-muted-foreground">
                    {details}
                  </p>
                ),
              }),
        },
      }),
      onClose: () => answer(false),
    });
    waiting.add(id);
    signal.addEventListener("abort", close, { once: true });
  });
}
