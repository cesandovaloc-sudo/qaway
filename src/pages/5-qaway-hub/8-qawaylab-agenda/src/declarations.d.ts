/// <reference types="vite/client" />

declare module '../AgendaAppPage' {
  const AgendaAppPage: import('react').ComponentType<Record<string, unknown>>
  export default AgendaAppPage
}

declare module '*.jsx' {
  const Component: import('react').ComponentType<Record<string, unknown>>
  export default Component
}
