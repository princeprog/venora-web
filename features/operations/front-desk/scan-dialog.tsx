"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"

import { FormAlert } from "@/components/shared/form-alert"
import { TextField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { Button } from "@/components/ui/button"
import { useScanCheckIn } from "@/hooks/mutation/operations/use-release-two-actions"
import { formErrors } from "@/lib/form-errors"
import { formatPeso, formatTime } from "@/lib/format"
import type { CheckInResult } from "@/services/operations/reservation.service"

/** The Shape Detection API is not in TypeScript's DOM types yet. */
type Detector = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> }
type DetectorConstructor = new (options: { formats: string[] }) => Detector

function barcodeDetector(): DetectorConstructor | null {
  if (typeof window === "undefined" || !("BarcodeDetector" in window)) return null
  if (!navigator.mediaDevices?.getUserMedia) return null
  return (window as unknown as { BarcodeDetector: DetectorConstructor }).BarcodeDetector
}

/**
 * Check-in from the QR code on the guest's booking page. The camera starts only when staff press the button, and
 * stops as soon as a code is read or the window closes. Typing the reference always works, including on browsers
 * without barcode detection.
 */
export function ScanDialog({ businessId, timeZone, onClose }: { businessId: string; timeZone: string; onClose: () => void }) {
  const scan = useScanCheckIn(businessId)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [camera, setCamera] = useState<"off" | "starting" | "on" | "blocked">("off")
  const [result, setResult] = useState<CheckInResult | null>(null)
  const canScan = barcodeDetector() !== null
  const errors = formErrors(scan.error)

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setCamera((c) => (c === "blocked" ? c : "off"))
  }

  useEffect(() => () => streamRef.current?.getTracks().forEach((track) => track.stop()), [])

  function submit(code: string) {
    if (!code || scan.isPending) return
    setResult(null)
    scan.mutate(code, { onSuccess: setResult })
  }

  async function startCamera() {
    const Detector = barcodeDetector()
    if (!Detector) return
    setCamera("starting")
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false })
      streamRef.current = stream
      const video = videoRef.current
      if (!video) return stopCamera()
      video.srcObject = stream
      await video.play()
      setCamera("on")
      const detector = new Detector({ formats: ["qr_code"] })
      const look = async () => {
        if (!streamRef.current) return
        try {
          const found = (await detector.detect(video)).find((code) => code.rawValue.trim().length > 0)
          if (found) {
            stopCamera()
            submit(found.rawValue.trim())
            return
          }
        } catch {
          // A frame that is not ready yet; try the next one.
        }
        window.setTimeout(look, 250)
      }
      look()
    } catch {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      setCamera("blocked")
    }
  }

  function typed(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    submit(String(new FormData(event.currentTarget).get("code") ?? "").trim())
  }

  return (
    <Modal
      open
      onClose={() => {
        stopCamera()
        onClose()
      }}
      title="Check in by QR code"
      description="Guests show the QR code on their booking page. The same check-in rules apply as at the desk."
    >
      <div className="grid gap-4">
        {canScan && (
          <div className="grid gap-2">
            <p className="text-sm text-muted-foreground">
              Venora uses the camera only while this window is open, to read the code. Nothing is recorded.
            </p>
            <video
              ref={videoRef}
              muted
              playsInline
              aria-label="Camera view"
              hidden={camera !== "on"}
              className="aspect-square w-full rounded-lg bg-black object-cover"
            />
            {camera === "on" ? (
              <Button type="button" variant="outline" onClick={stopCamera}>
                Stop the camera
              </Button>
            ) : (
              <Button type="button" onClick={startCamera} disabled={camera === "starting"}>
                {camera === "starting" ? "Starting the camera…" : "Use the camera"}
              </Button>
            )}
            {camera === "blocked" && (
              <p className="text-sm">The camera is not available. Allow it in the browser, or type the reference below.</p>
            )}
          </div>
        )}
        <form method="post" onSubmit={typed} className="grid gap-3">
          <TextField
            label="Booking reference"
            name="code"
            required
            maxLength={60}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            enterKeyHint="go"
            hint="As shown under the guest's QR code."
            error={errors.fields.code}
            data-autofocus={canScan ? undefined : true}
          />
          <FormAlert message={errors.message} />
          <Button type="submit" variant={canScan ? "outline" : "default"} disabled={scan.isPending}>
            Check in
          </Button>
        </form>
        <p role="status" className="text-sm font-medium">
          {result &&
            (result.alreadyCheckedIn
              ? `${result.booking.customer.name} was already checked in at ${formatTime(result.checkedInAt, timeZone)}.`
              : `${result.booking.customer.name} is checked in for ${result.booking.spaceName}.`) +
              (result.booking.balance > 0 ? ` ${formatPeso(result.booking.balance)} still to pay.` : "")}
        </p>
      </div>
    </Modal>
  )
}
