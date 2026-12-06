import React from 'react'
import WebV2Shell from './WebV2Shell'
import NavbarV2, { NavbarProvider } from './NavbarV2'
import FooterV2 from './FooterV2'

/**
 * Layout Web v2 por composición (slots/props: header, footer, children).
 * Encapsulado bajo .qw-v2 para no contaminar el Layout ni el Navbar originales.
 */
export default function WebV2Layout({ children, header, footer, className = '' }) {
  return (
    <WebV2Shell className={className}>
      <NavbarProvider>
        <div className="min-h-screen bg-white font-sans selection:bg-[#0057ff]/15 selection:text-[#0f172a]">
          {header ?? <NavbarV2 />}
          <main className="relative z-10">{children}</main>
          {footer ?? <FooterV2 />}
        </div>
      </NavbarProvider>
    </WebV2Shell>
  )
}
