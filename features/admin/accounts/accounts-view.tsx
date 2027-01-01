"use client"

import { useDeferredValue, useState } from "react"

import { CopyField } from "@/components/shared/copy-field"
import { DataTable } from "@/components/shared/data-table"
import { Modal } from "@/components/shared/modal"
import { PageHeader } from "@/components/shared/page-header"
import { QueryState } from "@/components/shared/query-state"
import { ReasonModal } from "@/components/shared/reason-modal"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useIssuePasswordReset } from "@/hooks/mutation/admin/use-issue-password-reset"
import { useUserSearch } from "@/hooks/queries/admin/use-user-search"
import { BILLING_TIME_ZONE, formatDateTime } from "@/lib/format"
import type { User } from "@/services/account/account.service"
import type { IssuedReset } from "@/services/user/user.service"

/** Account recovery without email: confirm the person's identity outside Venora, then share a reset link. */
export function AccountsView() {
  const [search, setSearch] = useState("")
  const query = useDeferredValue(search.trim())
  const users = useUserSearch(query)
  const issue = useIssuePasswordReset()
  const [resetting, setResetting] = useState<User | null>(null)
  const [issued, setIssued] = useState<{ user: User; reset: IssuedReset } | null>(null)

  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <PageHeader
        title="Accounts"
        description="When someone cannot sign in, confirm who they are (for example by a call to a number you already know), then create a reset link and share it privately."
      />
      <div className="grid max-w-sm gap-1">
        <label htmlFor="account-search" className="text-sm font-medium">
          Find an account
        </label>
        <Input
          id="account-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Name or email"
          autoComplete="off"
          aria-describedby="account-search-hint"
        />
        <p id="account-search-hint" className="text-xs text-muted-foreground">
          At least 2 characters.
        </p>
      </div>
      {query.length >= 2 && (
        <QueryState query={users} label="accounts">
          {(list) =>
            list.length === 0 ? (
              <p className="text-sm text-muted-foreground">No accounts match.</p>
            ) : (
              <DataTable caption="Matching accounts">
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Email</th>
                    <th scope="col">Mobile</th>
                    <th scope="col">Status</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((user) => (
                    <tr key={user.id}>
                      <th scope="row">
                        {user.name}
                        {user.platformAdmin && <div className="font-normal text-muted-foreground">Venora team</div>}
                      </th>
                      <td data-label="Email">{user.email}</td>
                      <td data-label="Mobile">{user.phone ?? "None"}</td>
                      <td data-label="Status">
                        <StatusBadge tone={user.active ? "success" : "neutral"}>
                          {user.active ? "Active" : "Deactivated"}
                        </StatusBadge>
                      </td>
                      <td>
                        {user.active && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              issue.reset()
                              setResetting(user)
                            }}
                          >
                            Create reset link
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )
          }
        </QueryState>
      )}
      <ReasonModal
        open={Boolean(resetting)}
        onClose={() => setResetting(null)}
        title="Create a reset link?"
        description={
          resetting &&
          `Only do this after confirming you are speaking with ${resetting.name}. Using the link signs them out everywhere.`
        }
        label="How you confirmed their identity"
        confirmLabel="Create link"
        pending={issue.isPending}
        error={issue.error}
        onConfirm={(reason) =>
          resetting &&
          issue.mutate(
            { userId: resetting.id, reason },
            {
              onSuccess: (reset) => {
                setIssued({ user: resetting, reset })
                setResetting(null)
              },
            }
          )
        }
      />
      <Modal
        open={Boolean(issued)}
        onClose={() => setIssued(null)}
        title="Share this reset link privately"
        description={
          issued &&
          `Send it only to ${issued.user.name}. It works once and expires ${formatDateTime(issued.reset.expiresAt, BILLING_TIME_ZONE)}.`
        }
      >
        {issued && (
          <div className="grid gap-4">
            <CopyField
              label="Reset link"
              value={issued.reset.link}
              description="This is the only time Venora shows the full link."
            />
            <Button type="button" className="justify-self-end" onClick={() => setIssued(null)} data-autofocus>
              Done
            </Button>
          </div>
        )}
      </Modal>
    </div>
  )
}
