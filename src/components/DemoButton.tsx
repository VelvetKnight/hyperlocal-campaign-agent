"use client";

import { useRouter } from "next/navigation";
import { demoRestaurant } from "@/lib/data";
import { useStore } from "@/lib/store";
import { Button } from "./ui";

export function DemoButton({
  label = "Try it with a sample restaurant",
  variant = "agent",
}: {
  label?: string;
  variant?: "agent" | "quiet" | "primary";
}) {
  const router = useRouter();
  return (
    <Button
      variant={variant}
      onClick={() => {
        useStore.getState().replaceAll(demoRestaurant(), []);
        router.push("/app");
      }}
    >
      {label}
    </Button>
  );
}
