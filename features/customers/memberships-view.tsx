"use client"

import { useState } from "react"
import { toast } from "sonner"

import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { ReasonModal } from "@/components/shared/reason-modal"
import { Button } from "@/components/ui/button"
import { RequirePermission } from "@/features/workspace/access-gate"
import { useWorkspace } from "@/features/workspace/workspace-context"
import { useCancelMembership } from "@/hooks/mutation/customers/use-customer-mutations"
import { useMemberships } from "@/hooks/queries/customers/use-customers"
import type { Membership as WorkspaceMembership } from "@/services/account/account.service"
import type { Membership } from "@/services/customers/customer.service"
import { MembershipTable } from "./components/membership-table"

const FILTERS = [
  { state: "active", label: "Not canceled" },
  { state: "canceled", label: "Canceled" },
  { state: "", label: "All" },
]

export function MembershipsScreen() {
  return (
    <RequirePermission permission="customers.manage">
      {(business) => <MembershipsView key={business.businessId} business={business} />}
    </RequirePermission>
  )
}

/** Every membership of the business, newest first. New ones are added from a guest's profile. */
function MembershipsView({ business }: { business: WorkspaceMembership }) {
  const { can } = useWorkspace()
  const [state, setState] = useState("active")
  const [canceling, setCanceling] = useState<Membership | null>(null)
  const memberships = useMemberships(business.businessId, state)
  const cancel = useCancelMembership(business.businessId)

  return (
    <div className="grid gap-4">
      <PageHeader
        title="Memberships"
        description="Guests with a discount on the court rental. Add one from the guest's page under Customers."
      />
      <div role="group" aria-label="Show memberships" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Button
            key={f.state}
            type="button"
            size="sm"
            variant={state === f.state ? "default" : "outline"}
            aria-pressed={state === f.state}
            onClick={() => setState(f.state)}
          >
            {f.label}
          </Button>
        ))}
      </div>
      <QueryState query={memberships} label="memberships">
        {(list) =>
          list.length === 0 ? (
            <p className="text-sm text-muted-foreground">No memberships here.</p>
          ) : (
            <MembershipTable
              memberships={list}
              showGuest
              onCancel={can("venue.manage") ? setCanceling : undefined}
            />
          )
        }
      </QueryState>
      <ReasonModal
        open={canceling !== null}
        onClose={() => {
          setCanceling(null)
          cancel.reset()
        }}
        title="End this membership?"
        description={
          canceling
            ? `${canceling.name} for ${canceling.customerName ?? "this guest"} stops applying to new prices. Bookings already made keep theirs.`
            : undefined
        }
        confirmLabel="End membership"
        destructive
        pending={cancel.isPending}
        error={cancel.error}
        onConfirm={(reason) =>
          canceling &&
          cancel.mutate(
            { membershipId: canceling.id, reason },
            {
              onSuccess: () => {
                toast.success("Membership ended")
                setCanceling(null)
              },
            }
          )
        }
      />
    </div>
  )
}
