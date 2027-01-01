"use client"

import { EyeIcon, EyeOffIcon } from "lucide-react"
import { useId, useState, type ComponentProps } from "react"

import { Input } from "@/components/ui/input"

/** A password field with a Show password toggle. Pasting is always allowed. */
export function PasswordInput(props: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false)
  const warningId = useId()
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className="pr-11" />
      <button
        type="button"
        aria-pressed={visible}
        aria-label="Show password"
        aria-describedby={warningId}
        onClick={() => setVisible((v) => !v)}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-md text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        {visible ? <EyeOffIcon aria-hidden="true" className="size-4" /> : <EyeIcon aria-hidden="true" className="size-4" />}
      </button>
      <span id={warningId} className="sr-only">
        Shows your password on the screen.
      </span>
    </div>
  )
}
