"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Input, Label, Textarea } from "@/components/ui/input";
import { createCampaign } from "@/app/actions/campaigns";
import { useToast } from "@/components/ui/toast";

export function CreateCampaignModal({ trigger }: { trigger?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const toast = useToast();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const result = await createCampaign({ name, description });
    setLoading(false);

    if (result.error) {
      toast({ title: "Could not create campaign", description: result.error, variant: "error" });
      return;
    }

    toast({ title: "Campaign created", variant: "success" });
    setOpen(false);
    setName("");
    setDescription("");
    router.refresh();
    if (result.data?.id) router.push(`/campaigns/${result.data.id}`);
  }

  return (
    <>
      <span onClick={() => setOpen(true)}>
        {trigger ?? (
          <Button>
            <Plus className="h-4 w-4" />
            Create Campaign
          </Button>
        )}
      </span>
      <Modal open={open} onClose={() => setOpen(false)} title="Create campaign" description="Organize leads into a focused calling list.">
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="campaign-name">Name</Label>
            <Input
              id="campaign-name"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Summer Leads"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="campaign-description">Description (optional)</Label>
            <Textarea
              id="campaign-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this list for?"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Create campaign
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
