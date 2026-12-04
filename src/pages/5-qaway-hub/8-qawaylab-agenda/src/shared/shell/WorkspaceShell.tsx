import React, { type ReactNode } from 'react'

export interface WorkspaceShellProps {
  children: ReactNode
}

export function WorkspaceShell({ children }: WorkspaceShellProps) {
  return <div className="agenda-v1 min-h-screen bg-page text-main">{children}</div>
}
