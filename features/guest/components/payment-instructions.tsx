/** How the venue takes payment, as the owner wrote it in settings (GCash, Maya, bank, cash, notes). */
const INSTRUCTION_LABELS: { key: string; label: string }[] = [
  { key: "gcash", label: "GCash" },
  { key: "maya", label: "Maya" },
  { key: "bank", label: "Bank transfer" },
  { key: "cash", label: "Cash" },
  { key: "notes", label: "Notes" },
]

export function PaymentInstructions({ instructions }: { instructions: Record<string, string> | null }) {
  const rows = INSTRUCTION_LABELS.filter((row) => instructions?.[row.key]?.trim())
  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">Ask the venue how to pay.</p>
  }
  return (
    <dl className="grid gap-3 text-sm">
      {rows.map((row) => (
        <div key={row.key} className="grid gap-0.5">
          <dt className="font-medium">{row.label}</dt>
          <dd className="whitespace-pre-line text-muted-foreground">{instructions?.[row.key]}</dd>
        </div>
      ))}
    </dl>
  )
}
