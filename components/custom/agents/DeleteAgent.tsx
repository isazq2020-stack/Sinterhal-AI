"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type DeleteAgentProps = {
  openAlert: boolean;
  agentName?: string;
  deleting?: boolean;
  error?: string | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};

export default function DeleteAgent({
  openAlert,
  agentName,
  deleting = false,
  error,
  onOpenChange,
  onConfirm,
}: DeleteAgentProps) {
  return (
    <AlertDialog open={openAlert} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Agent?</AlertDialogTitle>
          <AlertDialogDescription>
            If you delete {agentName ? <><strong>&quot;{agentName}&quot;</strong></> : "this agent"}, this action cannot be reversed. Are you sure you want to delete the agent and all of its contents?
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleting}>No</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={deleting}
            onClick={onConfirm}
          >
            {deleting ? "Deleting..." : "Yes, delete agent"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
