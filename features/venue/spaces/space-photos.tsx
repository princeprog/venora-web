"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import Image from "next/image"
import { toast } from "sonner"

import { FormAlert } from "@/components/shared/form-alert"
import { TextField } from "@/components/shared/form-fields"
import { Modal } from "@/components/shared/modal"
import { Button } from "@/components/ui/button"
import { useSpaceImages } from "@/hooks/mutation/venue/use-space-mutations"
import { formErrors } from "@/lib/form-errors"
import type { Space, SpaceImage } from "@/services/venue/space.service"

const MAX_PHOTOS = 10
const MAX_BYTES = 5 * 1024 * 1024
const ACCEPTED = "image/jpeg,image/png,image/webp"

type Move = { imageId: string; direction: "earlier" | "later" }

/** Photos on the booking page, first one as the cover. Each needs a short description for screen reader users. */
export function SpacePhotos({ businessId, space }: { businessId: string; space: Space }) {
  const { upload, reorder, remove } = useSpaceImages(businessId, space.id)
  const images = [...space.images].sort((a, b) => a.sortOrder - b.sortOrder)
  const [announcement, setAnnouncement] = useState("")
  const [deleting, setDeleting] = useState<SpaceImage | null>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const lastMove = useRef<Move | null>(null)
  const order = images.map((i) => i.id).join()

  // React moves the photo's node to its new place, which can drop focus. Put focus back on the button that was
  // pressed, or on the other arrow once the photo reaches the end of the list.
  useEffect(() => {
    const move = lastMove.current
    if (!move || !listRef.current) return
    lastMove.current = null
    const item = listRef.current.querySelector(`[data-image-id="${move.imageId}"]`)
    const pressed = item?.querySelector<HTMLButtonElement>(`[data-move="${move.direction}"]`)
    const other = item?.querySelector<HTMLButtonElement>(`[data-move="${move.direction === "earlier" ? "later" : "earlier"}"]`)
    ;(pressed && !pressed.disabled ? pressed : other)?.focus()
  }, [order])

  function move(index: number, direction: Move["direction"]) {
    const target = direction === "earlier" ? index - 1 : index + 1
    const ids = images.map((i) => i.id)
    ;[ids[index], ids[target]] = [ids[target], ids[index]]
    lastMove.current = { imageId: ids[target], direction }
    reorder.mutate(ids, { onError: () => toast.error("The new order was not saved. Try again.") })
    // One message per move, in a status region that is always on the page.
    // A repeated message gets a trailing no-break space so screen readers read it again.
    const message = `Photo moved to position ${target + 1} of ${ids.length}.`
    setAnnouncement((previous) => (previous === message ? `${message}\u00a0` : message))
  }

  return (
    <section aria-labelledby="photos-heading" className="grid gap-3">
      <div>
        <h2 id="photos-heading" className="text-lg font-semibold">
          Photos
        </h2>
        <p className="text-sm text-muted-foreground">
          Up to {MAX_PHOTOS} JPEG, PNG or WebP photos, 5 MB each. The first photo is the cover on the booking page.
        </p>
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {images.length > 0 && (
        <ol ref={listRef} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((image, index) => (
            <li key={image.id} data-image-id={image.id} className="grid gap-2 rounded-lg border p-2">
              <Image
                src={image.url}
                alt={image.altText}
                width={480}
                height={270}
                className="aspect-video w-full rounded-md bg-muted object-cover"
              />
              <p className="text-sm">
                <span className="font-medium">{index === 0 ? "Cover" : `Photo ${index + 1}`}</span>
                {image.altText && <span className="text-muted-foreground"> · {image.altText}</span>}
              </p>
              <div className="flex flex-wrap gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  data-move="earlier"
                  disabled={index === 0 || reorder.isPending}
                  onClick={() => move(index, "earlier")}
                >
                  Move earlier<span className="sr-only">: photo {index + 1}</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  data-move="later"
                  disabled={index === images.length - 1 || reorder.isPending}
                  onClick={() => move(index, "later")}
                >
                  Move later<span className="sr-only">: photo {index + 1}</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    remove.reset()
                    setDeleting(image)
                  }}
                >
                  Delete<span className="sr-only"> photo {index + 1}</span>
                </Button>
              </div>
            </li>
          ))}
        </ol>
      )}
      {images.length < MAX_PHOTOS ? (
        <UploadForm upload={upload} />
      ) : (
        <p className="text-sm text-muted-foreground">This space has the most photos allowed. Delete one to add another.</p>
      )}
      <Modal open={Boolean(deleting)} onClose={() => setDeleting(null)} title="Delete this photo?">
        <div className="grid gap-4">
          <FormAlert message={formErrors(remove.error).message} />
          <p className="text-sm">Guests stop seeing it on the booking page.</p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" data-autofocus onClick={() => setDeleting(null)}>
              Keep photo
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={remove.isPending}
              onClick={() =>
                deleting &&
                remove.mutate(deleting.id, {
                  onSuccess: () => {
                    setDeleting(null)
                    toast.success("Photo deleted.")
                  },
                })
              }
            >
              Delete photo
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  )
}

function UploadForm({ upload }: { upload: ReturnType<typeof useSpaceImages>["upload"] }) {
  const formRef = useRef<HTMLFormElement>(null)
  const [fileError, setFileError] = useState<string>()
  const errors = formErrors(upload.error)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const file = data.get("file")
    if (!(file instanceof File) || file.size === 0) {
      setFileError("Choose a photo.")
      return
    }
    if (file.size > MAX_BYTES) {
      setFileError("This photo is larger than 5 MB. Choose a smaller one.")
      return
    }
    setFileError(undefined)
    upload.mutate(
      { file, altText: String(data.get("altText") ?? "").trim() },
      {
        onSuccess: () => {
          form.reset()
          toast.success("Photo added.")
        },
      }
    )
  }

  return (
    <form ref={formRef} method="post" onSubmit={onSubmit} className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2">
      {errors.message && (
        <div className="sm:col-span-2">
          <FormAlert message={errors.message} />
        </div>
      )}
      <TextField
        label="Photo"
        name="file"
        type="file"
        accept={ACCEPTED}
        required
        error={fileError ?? errors.fields.file}
      />
      <TextField
        label="Description"
        name="altText"
        autoComplete="off"
        maxLength={200}
        required
        hint="What the photo shows, for people who cannot see it."
        error={errors.fields.altText}
      />
      <div className="sm:col-span-2">
        <Button type="submit" disabled={upload.isPending}>
          {upload.isPending ? "Uploading…" : "Upload photo"}
        </Button>
      </div>
    </form>
  )
}
