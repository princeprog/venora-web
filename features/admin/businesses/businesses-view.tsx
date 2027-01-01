"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useDeferredValue, useState } from "react"
import { toast } from "sonner"

import { DataTable } from "@/components/shared/data-table"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { ReasonModal } from "@/components/shared/reason-modal"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useDeclineDemoRequest } from "@/hooks/mutation/demo-request/use-decline-demo-request"
import { useMarkDemoRequestContacted } from "@/hooks/mutation/demo-request/use-mark-demo-request-contacted"
import { useAdminBusinesses } from "@/hooks/queries/admin/use-admin-businesses"
import { useDemoRequests } from "@/hooks/queries/admin/use-demo-requests"
import { formErrors } from "@/lib/form-errors"
import { BILLING_TIME_ZONE, formatDate, formatDateTime } from "@/lib/format"
import { BUSINESS_STATE, DEMO_REQUEST_STATUS, labelFor } from "@/lib/labels"
import type { DemoRequest } from "@/services/demo-request/demo-request.service"
import { VENUE_TYPES } from "@/lib/labels"
import { CreateBusinessModal } from "./create-business-modal"

export function BusinessesView() {
  const router = useRouter()
  const [creating, setCreating] = useState<{ fromRequest: DemoRequest | null } | null>(null)
  const newRequests = useDemoRequests(false).data?.filter((r) => r.status === "new").length ?? 0

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <PageHeader
        title="Businesses"
        description="Create a business for a venue that joins, then invite its owner. Leads from the demo form are under Demo requests."
        actions={
          <Button type="button" onClick={() => setCreating({ fromRequest: null })}>
            New business
          </Button>
        }
      />
      <Tabs defaultValue="businesses">
        <TabsList>
          <TabsTrigger value="businesses">Businesses</TabsTrigger>
          <TabsTrigger value="requests">Demo requests{newRequests > 0 ? ` (${newRequests} new)` : ""}</TabsTrigger>
        </TabsList>
        <TabsContent value="businesses" className="pt-4">
          <BusinessList />
        </TabsContent>
        <TabsContent value="requests" className="pt-4">
          <DemoRequestList onConvert={(request) => setCreating({ fromRequest: request })} />
        </TabsContent>
      </Tabs>
      <CreateBusinessModal
        open={Boolean(creating)}
        fromRequest={creating?.fromRequest ?? null}
        onClose={() => setCreating(null)}
        onCreated={(business) => {
          setCreating(null)
          toast.success(`${business.name} was created. Invite its owner next.`)
          router.push(`/admin/businesses/${business.id}`)
        }}
      />
    </div>
  )
}

function BusinessList() {
  const [search, setSearch] = useState("")
  const query = useDeferredValue(search.trim())
  const businesses = useAdminBusinesses(query)

  return (
    <div className="grid gap-4">
      <div className="grid max-w-sm gap-1">
        <label htmlFor="business-search" className="text-sm font-medium">
          Search businesses
        </label>
        <Input
          id="business-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Name or booking page address"
          autoComplete="off"
        />
      </div>
      <QueryState query={businesses} label="businesses">
        {(list) =>
          list.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>{query ? "No businesses match" : "No businesses yet"}</EmptyTitle>
                <EmptyDescription>
                  {query ? "Try another name or email." : "Create one when a venue joins Venora."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <DataTable caption="Businesses">
              <thead>
                <tr>
                  <th scope="col">Business</th>
                  <th scope="col">Type</th>
                  <th scope="col">Owner email</th>
                  <th scope="col">Status</th>
                  <th scope="col">Created</th>
                </tr>
              </thead>
              <tbody>
                {list.map((business) => {
                  const state = labelFor(BUSINESS_STATE, business.state)
                  return (
                    <tr key={business.id}>
                      <th scope="row">
                        <Link href={`/admin/businesses/${business.id}`} className="text-primary underline underline-offset-4 hover:decoration-2">
                          {business.name}
                        </Link>
                        <div className="font-normal text-muted-foreground">/b/{business.slug}</div>
                      </th>
                      <td data-label="Type">{VENUE_TYPES.find((t) => t.value === business.type)?.label ?? business.type}</td>
                      <td data-label="Owner email">{business.ownerEmail}</td>
                      <td data-label="Status">
                        <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
                      </td>
                      <td data-label="Created">{formatDate(business.createdAt, BILLING_TIME_ZONE)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </DataTable>
          )
        }
      </QueryState>
    </div>
  )
}

function DemoRequestList({ onConvert }: { onConvert: (request: DemoRequest) => void }) {
  const [includeClosed, setIncludeClosed] = useState(false)
  const requests = useDemoRequests(includeClosed)
  const contacted = useMarkDemoRequestContacted()
  const decline = useDeclineDemoRequest()
  const [declining, setDeclining] = useState<DemoRequest | null>(null)

  return (
    <div className="grid gap-4">
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4"
          checked={includeClosed}
          onChange={(event) => setIncludeClosed(event.target.checked)}
        />
        Show converted and declined requests
      </label>
      <QueryState query={requests} label="demo requests">
        {(list) =>
          list.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>No demo requests</EmptyTitle>
                <EmptyDescription>Requests from the public demo form appear here.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <DataTable caption="Demo requests">
              <thead>
                <tr>
                  <th scope="col">Venue</th>
                  <th scope="col">Contact</th>
                  <th scope="col">Note</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((request) => {
                  const status = labelFor(DEMO_REQUEST_STATUS, request.status)
                  const openRequest = request.status === "new" || request.status === "contacted"
                  return (
                    <tr key={request.id}>
                      <th scope="row">
                        {request.venueName}
                        <div className="font-normal text-muted-foreground">
                          {formatDateTime(request.createdAt, BILLING_TIME_ZONE)}
                        </div>
                      </th>
                      <td data-label="Contact">
                        {request.contactName}
                        <div className="text-muted-foreground">{request.email}</div>
                        {request.phone && <div className="text-muted-foreground">{request.phone}</div>}
                      </td>
                      <td data-label="Note" className="max-w-xs text-pretty">
                        {request.note ?? "None"}
                      </td>
                      <td data-label="Status">
                        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                        {request.declineReason && <div className="mt-1 text-muted-foreground">{request.declineReason}</div>}
                      </td>
                      <td>
                        {openRequest && (
                          <div className="flex flex-wrap gap-2">
                            <Button type="button" size="sm" onClick={() => onConvert(request)}>
                              Create business
                            </Button>
                            {request.status === "new" && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={contacted.isPending}
                                onClick={() =>
                                  contacted.mutate(request.id, {
                                    onError: (error) => toast.error(formErrors(error).message ?? "Could not update."),
                                  })
                                }
                              >
                                Mark contacted
                              </Button>
                            )}
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                decline.reset()
                                setDeclining(request)
                              }}
                            >
                              Decline
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </DataTable>
          )
        }
      </QueryState>
      <ReasonModal
        open={Boolean(declining)}
        onClose={() => setDeclining(null)}
        title="Decline this request?"
        description={declining && `No business is created for ${declining.venueName}. The reason is kept with the request.`}
        confirmLabel="Decline request"
        destructive
        pending={decline.isPending}
        error={decline.error}
        onConfirm={(reason) =>
          declining &&
          decline.mutate(
            { requestId: declining.id, reason },
            {
              onSuccess: () => {
                setDeclining(null)
                toast.success("Request declined.")
              },
            }
          )
        }
      />
    </div>
  )
}
