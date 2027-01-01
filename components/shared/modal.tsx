"use client"

import { useEffect, useId, useRef, type ReactNode } from "react"
import { XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

type ModalProps = {
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  /** "wide" suits forms laid out in two columns. */
  size?: "default" | "wide"
  children: ReactNode
}

/**
 * A modal on the native <dialog>, opened with showModal(): the browser makes the page inert, keeps focus inside,
 * closes on Esc or the back gesture, and returns focus to the control that opened it. Content mounts only while
 * open, so each opening starts with a fresh form. Put data-autofocus on the field (or, for a destructive
 * confirmation, the safe button) that should take focus.
 *
 * The page behind is inert, so content inside must not rely on popups portaled to <body>; use NativeSelect.
 */
export function Modal({ open, onClose, title, description, size = "default", children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  return (
    <dialog
      ref={ref}
      className={`modal m-auto rounded-xl border bg-background p-0 text-foreground shadow-lg ${
        size === "wide" ? "w-[min(44rem,calc(100%-2rem))]" : "w-[min(32rem,calc(100%-2rem))]"
      }`}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={onClose}
    >
      {open && (
        <div className="grid gap-4 p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="grid gap-1">
              <h1 id={titleId} className="text-lg font-semibold">
                {title}
              </h1>
              {description && (
                <p id={descriptionId} className="text-sm text-muted-foreground">
                  {description}
                </p>
              )}
            </div>
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}>
              <XIcon aria-hidden="true" />
            </Button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}
