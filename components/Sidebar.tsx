'use client'
import { CalendarDays, Inbox, ListChecks, Timer, CheckCircle2, Tags, LayoutGrid } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const items = [
  { href: '/inbox', label: 'Inbox', icon: Inbox },
  { href: '/today', label: 'Today', icon: CalendarDays },
  { href: '/calendar', label: 'Calendar', icon: LayoutGrid },
  { href: '/focus', label: 'Focus', icon: Timer },
  { href: '/completed', label: 'Completed', icon: CheckCircle2 },
  { href: '/tags', label: 'Tags', icon: Tags },
  { href: '/projects', label: 'Projects', icon: ListChecks },
  { href: '/board', label: 'Board', icon: LayoutGrid },
]

export default function Sidebar() {
  const pathname = usePathname()
  return (
    <nav className="p-3">
      <h1 className="mb-2 px-2 text-lg font-semibold tracking-tight">Planner</h1>
      <ul className="space-y-1">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href
          return (
            <li key={href}>
              <Link
                href={href}
                className={
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm ' +
                  (active ? 'bg-neutral-800 text-white' : 'text-neutral-300 hover:bg-neutral-900')
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}