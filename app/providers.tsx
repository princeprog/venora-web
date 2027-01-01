"use client"

import { QueryClientProvider } from "@tanstack/react-query"
import type { ReactNode } from "react"

import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { getQueryClient } from "@/lib/query-client"

export function Providers({ children, nonce }: { children: ReactNode; nonce?: string }) {
  // No useState: getQueryClient already returns one stable browser client.
  const queryClient = getQueryClient()
  return (
    <QueryClientProvider client={queryClient}>
      {/* The theme's inline script runs only with the page's nonce (see proxy.ts). */}
      <ThemeProvider nonce={nonce}>
        {children}
        <Toaster position="top-center" />
      </ThemeProvider>
    </QueryClientProvider>
  )
}
