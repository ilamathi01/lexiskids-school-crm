
import { createFileRoute, redirect } from "@tanstack/react-router";

import { CrmScreen } from "./_authenticated/index";
import { hasLocalDemoSession } from "@/lib/local-demo";

export const Route = createFileRoute("/demo")({
  ssr: false,

  beforeLoad: () => {
    if (!hasLocalDemoSession()) {
      throw redirect({
        to: "/auth",
        replace: true,
      });
    }
  },

  validateSearch: (
    search: Record<string, unknown>,
  ): {
    m?: string;
    tab?: string;
  } => ({
    m: typeof search.m === "string" ? search.m : undefined,
    tab: typeof search.tab === "string" ? search.tab : undefined,
  }),

  head: () => ({
    meta: [
      {
        title: "Local Demo · Lexis Kids Playschool CRM",
      },
      {
        name: "description",
        content:
          "Local demonstration of Lexis Kids Playschool CRM using sample records.",
      },
      {
        property: "og:title",
        content: "Local Demo · Lexis Kids Playschool CRM",
      },
      {
        property: "og:description",
        content:
          "School management demonstration using sample records.",
      },
      {
        property: "og:type",
        content: "website",
      },
      {
        name: "twitter:card",
        content: "summary",
      },
      {
        name: "robots",
        content: "noindex, nofollow",
      },
    ],
  }),

  component: DemoPage,
});

function DemoPage() {
  return <CrmScreen {...Route.useSearch()} />;
}
