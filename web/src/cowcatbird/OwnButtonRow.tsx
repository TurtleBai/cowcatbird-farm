import { scopeProjectRef } from "@t3tools/client-runtime/environment";
import { scratchProjectDefaultLabel } from "@t3tools/client-runtime/state/scratch-project-title";
import type { EnvironmentId, ProjectId } from "@t3tools/contracts/baseSchemas";
import { msg, useMessages } from "gt-react";
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { Button } from "../components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { SharedTooltipTrigger } from "../components/ui/shared-tooltip";
import { Switch } from "../components/ui/switch";
import { Textarea } from "../components/ui/textarea";
import { useProject } from "../state/entities";
import {
  addButton,
  buttonsFor,
  changeButton,
  isReady,
  removeButton,
  tidyButtons,
  useOwnButtons,
  type OwnButton,
} from "./ownButtons";

function ButtonRow(props: {
  readonly button: OwnButton;
  readonly project: string;
  /** Null for a chat without a project, which has no place to keep a button to. */
  readonly projectName: string | null;
  readonly isNew: boolean;
}) {
  const { button, projectName } = props;
  const m = useMessages();
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border/60 p-3">
      <div className="flex items-center gap-2">
        <Input
          autoFocus={props.isNew}
          className="flex-1"
          value={button.name}
          maxLength={40}
          placeholder={m(msg("Name on the button"))}
          aria-label={m(msg("Name on the button"))}
          onChange={(event) => changeButton(button.id, { name: event.target.value })}
        />
        <Button
          variant="ghost-destructive"
          size="icon-sm"
          aria-label={m(msg`Remove ${{ name: button.name || m(msg("this button")) }}`)}
          onClick={() => removeButton(button.id)}
        >
          <Trash2Icon />
        </Button>
      </div>
      <Textarea
        value={button.message}
        rows={2}
        placeholder={m(msg("What it sends when you click it"))}
        aria-label={m(msg("What it sends when you click it"))}
        onChange={(event) => changeButton(button.id, { message: event.target.value })}
      />
      {projectName === null ? null : (
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <Switch
            size="sm"
            checked={button.project !== null}
            onCheckedChange={(only) =>
              changeButton(button.id, { project: only ? props.project : null })
            }
          />
          {m(msg`Only show it in ${{ project: projectName }}`)}
        </label>
      )}
    </div>
  );
}

/** One click for what you type a lot. Anything typed below goes along. */
export function OwnButtons(props: {
  readonly environmentId: EnvironmentId;
  readonly projectId: ProjectId;
  readonly disabled: boolean;
  readonly onSend: (message: string) => void;
}) {
  const { environmentId, projectId } = props;
  const m = useMessages();
  const project = `${environmentId}:${projectId}`;
  const here = useProject(scopeProjectRef(environmentId, projectId));
  const projectName =
    here === null || scratchProjectDefaultLabel(here, m) !== null ? null : here.title;
  const buttons = buttonsFor(
    useOwnButtons((state) => state.buttons),
    project,
  );
  const [editing, setEditing] = useState(false);
  const [newId, setNewId] = useState<string | null>(null);
  const startAdding = () => setNewId(addButton());
  const ready = buttons.filter(isReady);
  return (
    <div className="relative flex flex-wrap items-center gap-1.5 px-2.5 pt-2.5" data-own-buttons>
      {ready.map((button) => (
        <SharedTooltipTrigger
          key={button.id}
          render={
            <Button
              variant="secondary"
              size="xs"
              className="max-w-full"
              disabled={props.disabled}
              onClick={() => props.onSend(button.message.trim())}
            />
          }
          label={button.message}
          side="top"
        >
          <span className="truncate">{button.name}</span>
        </SharedTooltipTrigger>
      ))}
      <Button
        variant="ghost-muted"
        size={ready.length === 0 ? "xs" : "icon-xs"}
        aria-label={m(msg("Change your buttons"))}
        onClick={() => setEditing(true)}
      >
        <PencilIcon />
        {ready.length === 0 ? m(msg("Make your own buttons")) : null}
      </Button>
      <Dialog
        open={editing}
        onOpenChange={(open) => {
          setEditing(open);
          setNewId(null);
          if (!open) tidyButtons();
        }}
      >
        <DialogPopup>
          <DialogHeader>
            <DialogTitle>{m(msg("Your buttons"))}</DialogTitle>
            <DialogDescription>
              {m(
                msg(
                  "A click sends the message right away. Anything you already typed goes along with it.",
                ),
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogPanel scrollFade={false}>
            {buttons.map((button) => (
              <ButtonRow
                key={button.id}
                button={button}
                project={project}
                projectName={projectName}
                isNew={button.id === newId}
              />
            ))}
            <Button variant="outline" size="sm" onClick={startAdding}>
              <PlusIcon />
              {m(msg("Add a button"))}
            </Button>
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button />}>{m(msg("Done"))}</DialogClose>
          </DialogFooter>
        </DialogPopup>
      </Dialog>
    </div>
  );
}
