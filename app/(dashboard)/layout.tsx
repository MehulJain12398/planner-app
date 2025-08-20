import Sidebar from '@/components/Sidebar'
import Header from '@/components/Header'
import { QueryProvider } from '@/providers/query-client'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <div className="grid min-h-screen grid-cols-[280px_1fr] grid-rows-[56px_1fr]">
        <aside className="row-span-2 row-start-1 col-start-1 border-r border-neutral-800 bg-neutral-950">
          <Sidebar />
        </aside>
        <header className="col-start-2 row-start-1 border-b border-neutral-800 bg-neutral-950/80 backdrop-blur">
          <Header />
        </header>
        <main className="col-start-2 row-start-2 overflow-auto">
          <div className="mx-auto max-w-6xl p-6">{children}</div>
        </main>
      </div>
    </QueryProvider>
  )
}
