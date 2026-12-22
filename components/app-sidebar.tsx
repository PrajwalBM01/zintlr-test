"use client"

import Image from "next/image"
import Link from "next/link"
import { ZintlrLogo } from "@/components/zintlr-logo"
import {
  CircleHelp,
  Coins,
  History,
  LayoutDashboard,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"

const workspace = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Team members", icon: Users },
  { label: "Credits", icon: Coins },
  { label: "Activity", icon: History },
]

const utilities = [
  { label: "Settings", icon: Settings },
  { label: "Help center", icon: CircleHelp },
]

const profile = {
  name: "Alex Morgan",
  role: "Team manager",
  avatar: "/avatar.svg",
}

function NavigationLinks({
  items,
}: {
  items: { label: string; icon: LucideIcon }[]
}) {
  const { setOpenMobile } = useSidebar()

  return (
    <SidebarMenu className="gap-1">
      {items.map(({ label, icon: Icon }) => (
        <SidebarMenuItem key={label}>
          <SidebarMenuButton
            render={<Link href="/" onNavigate={() => setOpenMobile(false)} />}
            aria-label={label}
            tooltip={label}
            className="h-11 gap-3 rounded-lg font-medium text-slate-600 group-data-[collapsible=icon]:size-11! group-data-[collapsible=icon]:justify-center has-[>svg:first-child]:pl-3 dark:text-slate-300 [&_svg]:size-5"
          >
            <Icon strokeWidth={1.8} aria-hidden="true" />
            <span className="group-data-[collapsible=icon]:hidden">
              {label}
            </span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  )
}

export function AppSidebar() {
  const { open, isMobile } = useSidebar()
  const toggleLabel = isMobile
    ? "Close navigation"
    : open
      ? "Collapse sidebar"
      : "Expand sidebar"

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-20 flex-row items-center justify-between overflow-hidden pr-4 pl-6 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
        <div className="flex items-center gap-2.5 font-heading text-2xl font-bold tracking-tight group-data-[collapsible=icon]:hidden">
          <ZintlrLogo />
          Zintlr
        </div>
        <SidebarTrigger
          title={toggleLabel}
          aria-label={toggleLabel}
          aria-expanded={isMobile || open}
          className="size-9 rounded-lg text-slate-500 dark:text-slate-400"
        >
          {!open && !isMobile ? <ZintlrLogo /> : undefined}
        </SidebarTrigger>
      </SidebarHeader>
      <SidebarContent className="px-3.5 pt-4 pb-3 group-data-[collapsible=icon]:overflow-y-auto">
        <nav aria-label="Workspace" className="flex flex-1 flex-col gap-8">
          <div>
            <p className="mb-3 pl-3 text-[11px] font-semibold tracking-widest text-slate-500 uppercase group-data-[collapsible=icon]:hidden dark:text-slate-400">
              Workspace
            </p>
            <NavigationLinks items={workspace} />
          </div>
          <div className="mt-auto">
            <NavigationLinks items={utilities} />
          </div>
        </nav>
      </SidebarContent>
      <SidebarFooter className="flex-row items-center gap-3 overflow-hidden border-t border-sidebar-border px-6 py-5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
        <Image
          src={profile.avatar}
          width={40}
          height={40}
          alt=""
          title={profile.name}
          className="shrink-0 rounded-full"
        />
        <div className="min-w-0 whitespace-nowrap group-data-[collapsible=icon]:sr-only">
          <p className="truncate text-sm font-semibold">{profile.name}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
            {profile.role}
          </p>
        </div>
      </SidebarFooter>
    </Sidebar>
  )
}
