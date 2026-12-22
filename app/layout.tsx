import { Geist, Geist_Mono, Inter } from "next/font/google"

import "./globals.css"
import { ZintlrLogo } from "@/components/zintlr-logo"
import { AppSidebar } from "@/components/app-sidebar"
import { ThemeProvider } from "@/components/theme-provider"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/toast"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

const geistHeading = Geist({ subsets: ["latin"], variable: "--font-heading" })

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontMono.variable,
        "font-sans",
        inter.variable,
        geistHeading.variable
      )}
    >
      <body>
        <ThemeProvider>
          <Toaster />
          <TooltipProvider>
            <SidebarProvider
              className="flex-col md:flex-row"
              style={
                { "--sidebar-width-icon": "4.5rem" } as React.CSSProperties
              }
            >
              <AppSidebar />
              <SidebarTrigger
                className="m-3 size-10 md:hidden"
                aria-label="Open navigation"
              >
                <ZintlrLogo />
              </SidebarTrigger>
              <SidebarInset className="min-w-0">{children}</SidebarInset>
            </SidebarProvider>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
