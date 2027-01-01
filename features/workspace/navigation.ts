import {
  BanknoteIcon,
  BuildingIcon,
  CalendarDaysIcon,
  ChartColumnIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  ConciergeBellIcon,
  CreditCardIcon,
  ConstructionIcon,
  ContactIcon,
  IdCardIcon,
  HistoryIcon,
  HourglassIcon,
  HouseIcon,
  KeyRoundIcon,
  LandPlotIcon,
  MailPlusIcon,
  MapPinIcon,
  ReceiptIcon,
  Undo2Icon,
  SettingsIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TagIcon,
  TicketPercentIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react"

export type NavItem = {
  href: string
  label: string
  icon: LucideIcon
  /** Shown only when the person's role has this permission at the current business. */
  permission?: string
}

export type NavGroup = { label: string; items: NavItem[]; platformAdminOnly?: boolean; businessOnly?: boolean }

/** The guide's route groups (p. 19). Each milestone adds its screens here. */
export const NAVIGATION: NavGroup[] = [
  {
    label: "Operations",
    businessOnly: true,
    items: [
      { href: "/dashboard", label: "Dashboard", icon: HouseIcon },
      { href: "/calendar", label: "Calendar", icon: CalendarDaysIcon, permission: "calendar.view" },
      { href: "/check-ins", label: "Front desk", icon: ConciergeBellIcon, permission: "calendar.view" },
      { href: "/reservations", label: "Reservations", icon: ClipboardListIcon, permission: "calendar.view" },
      { href: "/onboarding", label: "Setup", icon: ClipboardCheckIcon, permission: "venue.manage" },
    ],
  },
  {
    label: "Customers",
    businessOnly: true,
    items: [
      { href: "/customers", label: "Customers", icon: ContactIcon, permission: "customers.manage" },
      { href: "/waiting-list", label: "Waiting list", icon: HourglassIcon, permission: "calendar.view" },
      { href: "/memberships", label: "Memberships", icon: IdCardIcon, permission: "customers.manage" },
    ],
  },
  {
    label: "Facilities",
    businessOnly: true,
    items: [
      { href: "/branches", label: "Branches", icon: MapPinIcon, permission: "venue.manage" },
      { href: "/spaces", label: "Spaces", icon: LandPlotIcon, permission: "venue.manage" },
      { href: "/maintenance", label: "Maintenance", icon: ConstructionIcon, permission: "venue.manage" },
    ],
  },
  {
    label: "Commercial",
    businessOnly: true,
    items: [
      { href: "/payments", label: "Payments", icon: BanknoteIcon, permission: "payments.verify" },
      { href: "/refunds", label: "Refunds", icon: Undo2Icon, permission: "bookings.manage" },
      { href: "/pricing", label: "Pricing", icon: TagIcon, permission: "venue.manage" },
      { href: "/services", label: "Services", icon: SparklesIcon, permission: "venue.manage" },
      { href: "/vouchers", label: "Vouchers", icon: TicketPercentIcon, permission: "venue.manage" },
    ],
  },
  {
    label: "Reporting",
    businessOnly: true,
    items: [
      { href: "/reports", label: "Reports", icon: ChartColumnIcon, permission: "reports.view" },
      { href: "/activity-history", label: "Activity history", icon: HistoryIcon, permission: "reports.view" },
    ],
  },
  {
    label: "Administration",
    businessOnly: true,
    items: [
      { href: "/staff", label: "Staff", icon: UsersIcon, permission: "staff.manage" },
      { href: "/roles", label: "Roles", icon: ShieldCheckIcon, permission: "staff.manage" },
      { href: "/settings", label: "Settings", icon: SettingsIcon, permission: "venue.manage" },
      { href: "/subscription", label: "Subscription", icon: CreditCardIcon, permission: "billing.manage" },
    ],
  },
  {
    label: "Venora Admin",
    platformAdminOnly: true,
    items: [
      { href: "/admin/businesses", label: "Businesses", icon: BuildingIcon },
      { href: "/admin/invitations", label: "Owner invitations", icon: MailPlusIcon },
      { href: "/admin/billing", label: "Billing", icon: ReceiptIcon },
      { href: "/admin/accounts", label: "Accounts", icon: KeyRoundIcon },
    ],
  },
]
