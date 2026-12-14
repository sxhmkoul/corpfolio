"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { updateSettings } from "../actions";

export function PublishNow() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await updateSettings({ published: true });
          if (!res.ok) return void toast.error(res.error);
          toast.success("Your page is live");
          router.refresh();
        })
      }
    >
      {pending ? "Publishing…" : "Publish my page"}
    </Button>
  );
}
