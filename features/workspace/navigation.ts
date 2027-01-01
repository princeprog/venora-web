import {
  BuildingIcon,
  HouseIcon,
  KeyRoundIcon,
  MailPlusIcon,
  ShieldCheckIcon,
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
    items: [{ href: "/dashboard", label: "Dashboard", icon: HouseIcon }],
  },
  {
    label: "Administration",
    businessOnly: true,
    items: [
      { href: "/staff", label: "Staff", icon: UsersIcon, permission: "staff.manage" },
      { href: "/roles", label: "Roles", icon: ShieldCheckIcon, permission: "staff.manage" },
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
