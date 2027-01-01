"use client"

import { useState } from "react"
import { PlusIcon } from "lucide-react"

import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { Button } from "@/components/ui/button"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useWorkspace } from "@/features/workspace/workspace-context"
import { useCalendar, useCalendarStream } from "@/hooks/queries/operations/use-calendar"
import { todayIn } from "@/lib/dates"
import { temporal } from "@/lib/temporal"
import type { Membership } from "@/services/account/account.service"
import { BranchPicker, WithWorkBranch, type WorkBranch } from "@/components/shared/work-branch"
import { DayNav } from "../components/day-nav"
import { CalendarGrid } from "./calendar-grid"
import { NewBookingDialog } from "./new-booking-dialog"

export function CalendarScreen() {
  return (
    <RequirePermission permission="calendar.view">
      {(business) => (
        <WithWorkBranch key={business.businessId} business={business}>
          {(work) => <CalendarView key={work.branch.id} business={business} work={work} />}
        </WithWorkBranch>
      )}
    </RequirePermission>
  )
}

function CalendarView({ business, work }: { business: Membership; work: WorkBranch }) {
  const { can } = useWorkspace()
  const timeZone = work.branch.timeZone
  const today = todayIn(timeZone)
  const [date, setDate] = useState(today)
  const [booking, setBooking] = useState(false)
  const calendar = useCalendar(business.businessId, work.branch.id, date)
  useCalendarStream(business.businessId, work.branch.id)
  const now = temporal().Now.plainTimeISO(timeZone)

  return (
    <div className="grid gap-4">
      <PageHeader
        title="Calendar"
        description={`Bookings and closures at ${work.branch.name}, in ${timeZone.replace("_", " ")} time. It updates by itself.`}
        actions={
          can("bookings.manage") && (
            <Button type="button" onClick={() => setBooking(true)}>
              <PlusIcon aria-hidden="true" />
              New booking
            </Button>
          )
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DayNav date={date} today={today} onChange={setDate} />
        <BranchPicker work={work} />
      </div>
      <QueryState query={calendar} label="the calendar">
        {(day) => (
          <>
            <CalendarGrid day={day} nowMinutes={date === today ? now.hour * 60 + now.minute : null} />
            {booking && (
              <NewBookingDialog
                businessId={business.businessId}
                spaces={day.spaces.filter((s) => s.status === "active")}
                date={date}
                today={today}
                onClose={() => setBooking(false)}
              />
            )}
          </>
        )}
      </QueryState>
    </div>
  )
}
