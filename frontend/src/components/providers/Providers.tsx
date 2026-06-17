"use client";

import { SWRConfig } from "swr";
import { Toaster } from "react-hot-toast";
import { fetcher } from "@/lib/api";
import { ReactNode } from "react";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <SWRConfig
      value={{
        fetcher,
        revalidateOnFocus: false,
        shouldRetryOnError: false,
      }}
    >
      {children}
      <Toaster position="top-center" />
    </SWRConfig>
  );
}
