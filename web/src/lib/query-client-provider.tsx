"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider as TanstackProvider } from "@tanstack/react-query";

export function QueryClientProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1 },
        },
      }),
  );

  return <TanstackProvider client={client}>{children}</TanstackProvider>;
}
