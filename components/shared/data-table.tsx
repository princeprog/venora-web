import { useId, type ReactNode } from "react"

/**
 * A semantic table in a keyboard-scrollable region named by its caption. Styles are in globals.css (.data-table):
 * the header sticks while scrolling, and in a narrow container each row becomes a card. Give every <td> a
 * data-label with its column name so the card shows it; make the first cell of each row a <th scope="row">.
 */
export function DataTable({
  caption,
  showCaption = false,
  children,
}: {
  caption: string
  showCaption?: boolean
  children: ReactNode
}) {
  const captionId = useId()
  return (
    <div
      role="region"
      aria-labelledby={captionId}
      tabIndex={0}
      className="table-region rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <table className="data-table">
        <caption id={captionId} className={showCaption ? "pb-2 text-start font-medium" : "sr-only"}>
          {caption}
        </caption>
        {children}
      </table>
    </div>
  )
}
