"use client"

import { useId } from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { addDays } from "@/lib/dates"

/** Moves between branch-local days; the date input accepts any day. */
export function DayNav({ date, today, onChange }: { date: string; today: string; onChange: (date: string) => void }) {
  const id = useId()
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="icon" aria-label="Previous day" onClick={() => onChange(addDays(date, -1))}>
        <ChevronLeftIcon aria-hidden="true" />
      </Button>
      <label htmlFor={id} className="sr-only">
        Date
      </label>
      <Input
        id={id}
        type="date"
        value={date}
        onChange={(event) => event.currentTarget.value && onChange(event.currentTarget.value)}
        className="w-auto"
      />
      <Button type="button" variant="outline" size="icon" aria-label="Next day" onClick={() => onChange(addDays(date, 1))}>
        <ChevronRightIcon aria-hidden="true" />
      </Button>
      {date !== today && (
        <Button type="button" variant="ghost" onClick={() => onChange(today)}>
          Today
        </Button>
      )}
    </div>
  )
}
