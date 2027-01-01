import {
  BuildingIcon,
  ClipboardCheckIcon,
  ConstructionIcon,
  HouseIcon,
  KeyRoundIcon,
  LandPlotIcon,
  MailPlusIcon,
  MapPinIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TagIcon,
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
      { href: "/onboarding", label: "Setup", icon: ClipboardCheckIcon, permission: "venue.manage" },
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
      { href: "/pricing", label: "Pricing", icon: TagIcon, permission: "venue.manage" },
      { href: "/services", label: "Services", icon: SparklesIcon, permission: "venue.manage" },
    ],
  },
  {
    label: "Administration",
    businessOnly: true,
    items: [
      { href: "/staff", label: "Staff", icon: UsersIcon, permission: "staff.manage" },
      { href: "/roles", label: "Roles", icon: ShieldCheckIcon, permission: "staff.manage" },
      { href: "/settings", label: "Settings", icon: SettingsIcon, permission: "venue.manage" },
    ],
  },
  {
    label: "Venora Admin",
    platformAdminOnly: true,
    items: [
      { href: "/admin/businesses", label: "Businesses", icon: BuildingIcon },
      { href: "/admin/invitations", label: "Owner invitations", icon: MailPlusIcon },
      { href: "/admin/accounts", label: "Accounts", icon: KeyRoundIcon },
    ],
  },
]
