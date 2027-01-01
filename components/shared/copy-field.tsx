"use client"

import { useEffect, useId, useRef, useState } from "react"
import { CheckIcon, CopyIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

/** VoiceOver skips a message identical to the last one, so a repeat gets an invisible no-break space. */
let lastMessage = ""

/**
 * A value people copy and share themselves, such as an invitation or reset link. The field stays selectable, so
 * the value can still be copied by hand when the browser denies clipboard access.
 */
export function CopyField({ label, value, description }: { label: string; value: string; description?: string }) {
  const inputId = useId()
  const descriptionId = useId()
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle")
  const [message, setMessage] = useState("")
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function copy() {
    window.clearTimeout(timer.current)
    setState("idle")
    setMessage("")
    let ok = true
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      ok = false
    }
    let text = ok ? "Copied" : "Copy failed. Select the text and copy it yourself."
    if (text === lastMessage) text += "\u00A0"
    lastMessage = text
    // Write the message on the next frame so the emptied live region announces it again.
    requestAnimationFrame(() => {
      setState(ok ? "copied" : "failed")
      setMessage(text)
    })
    timer.current = window.setTimeout(() => {
      setState("idle")
      setMessage("")
    }, 2500)
  }

  return (
    <Field>
      <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
      <div className="flex gap-2">
        <Input
          id={inputId}
          readOnly
          value={value}
          onFocus={(event) => event.currentTarget.select()}
          className="font-mono text-xs"
          aria-describedby={description ? descriptionId : undefined}
        />
        {/* Never disabled while showing feedback: copying again is harmless and keeps keyboard focus. */}
        <Button type="button" variant="outline" className="min-h-6 min-w-6 shrink-0" onClick={copy}>
          {state === "copied" ? <CheckIcon aria-hidden="true" /> : <CopyIcon aria-hidden="true" />}
          Copy
        </Button>
      </div>
      {/* Visible feedback and live region in one element, outside the button so it is announced. */}
      <p
        role="status"
        className={`min-h-5 text-sm transition-opacity ${message ? "opacity-100" : "opacity-0"} ${state === "failed" ? "text-destructive" : "text-muted-foreground"}`}
      >
        {message}
      </p>
      {description && <FieldDescription id={descriptionId}>{description}</FieldDescription>}
    </Field>
  )
}
