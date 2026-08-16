"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { seedDemoData } from "@/app/actions/demo";
import { useToast } from "@/components/ui/toast";

export function LoadDemoButton({ variant = "secondary" as const }: { variant?: "primary" | "secondary" }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const toast = useToast();

  async function onClick() {
    setLoading(true);
    const result = await seedDemoData();
    setLoading(false);
    if (result.error) {
      toast({ title: "Could not load demo data", description: result.error, variant: "error" });
      return;
    }
    toast({ title: "Demo data loaded", description: "15 sample leads are ready to call.", variant: "success" });
    router.refresh();
  }

  return (
    <Button variant={variant} onClick={onClick} loading={loading}>
      <Sparkles className="h-4 w-4" />
      Load demo data
    </Button>
  );
}
