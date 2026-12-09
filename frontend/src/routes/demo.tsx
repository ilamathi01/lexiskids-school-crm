import { createFileRoute, redirect } from "@tanstack/react-router";
import { CrmScreen } from "./_authenticated/index";
import { hasLocalDemoSession } from "@/lib/local-demo";

export const Route = createFileRoute("/demo")({
  ssr: false,
  beforeLoad: () => {
    if (!hasLocalDemoSession()) throw redirect({ to: "/auth", replace: true });
  },
  validateSearch: (
    s: Record<string, unknown>,
  ): { m?: string | undefined; tab?: string | undefined } => ({
    m: typeof s["m"] === "string" ? s["m"] : undefined,
    tab: typeof s["tab"] === "string" ? s["tab"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Local demo · Playschool Management System" },
      {
        name: "description",
        content: "Local demonstration of school management with sample records.",
      },
      { property: "og:title", content: "Local demo · Playschool Management System" },
      {
        property: "og:description",
        content: "School management demonstration with sample records.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: function DemoRoute() {
    return <CrmScreen {...Route.useSearch()} />;
  },
});
