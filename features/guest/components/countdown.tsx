"use client"

import { useEffect, useState } from "react"

import { formatCountdown, secondsUntil } from "@/lib/dates"

/**
 * Time left to pay, updated every second. role="timer" is not announced on every tick; the deadline itself is
 * shown as a clock time next to it, so nobody needs to listen to the count.
 */
export function Countdown({ until, onExpired }: { until: string; onExpired?: () => void }) {
  const [left, setLeft] = useState(() => secondsUntil(until))

  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = secondsUntil(until)
      setLeft(next)
      if (next <= 0) {
        window.clearInterval(timer)
        onExpired?.()
      }
    }, 1000)
    return () => window.clearInterval(timer)
  }, [until, onExpired])

  return (
    <span role="timer" className="font-mono tabular-nums">
      {formatCountdown(left)}
    </span>
  )
}
