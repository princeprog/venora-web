import type { Metadata } from "next"

import { OnboardingScreen } from "@/features/venue/setup/onboarding-view"

export const metadata: Metadata = { title: "Set up your venue" }

export default function Page() {
  return <OnboardingScreen />
}
