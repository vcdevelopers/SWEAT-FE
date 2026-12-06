import { createFileRoute } from "@tanstack/react-router";
import { PulseCubeWorkspace } from "@/components/pulsecube/PulseCubeWorkspace";

export const Route = createFileRoute("/_shell/pulsecube")({
  head: () => ({
    meta: [
      { title: "PulseCube · PerformanceOS Admin" },
      { name: "description", content: "Captured member failures and one-click fixes." },
    ],
  }),
  component: () => <PulseCubeWorkspace />,
});
