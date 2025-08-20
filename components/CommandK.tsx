'use client'
import * as React from 'react'
import { Command } from 'cmdk'
import { useRouter } from 'next/navigation'

export default function CommandK() {
  const [open, setOpen] = React.useState(false)
  const router = useRouter()

  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault(); setOpen((v) => !v)
      }
      if (e.key.toLowerCase() === 'q') setOpen(true)
    }
    window.addEventListener('keydown', onKey as any)
    return () => window.removeEventListener('keydown', onKey as any)
  }, [])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 grid place-items-start bg-black/50 p-4 pt-24" onClick={() => setOpen(false)}>
      <div className="mx-auto w-full max-w-xl overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-950" onClick={(e) => e.stopPropagation()}>
        <Command label="Global Search" className="max-h-[60vh] overflow-hidden">
          <Command.Input autoFocus placeholder="Search pages…" className="w-full bg-neutral-950 px-4 py-3 text-sm outline-none" />
          <Command.List className="max-h-[50vh] overflow-auto">
            <Command.Empty className="p-3 text-sm text-neutral-400">No results.</Command.Empty>
            <Command.Group heading="Navigate">
              {[
                { label: 'Today', href: '/today' },
                { label: 'Inbox', href: '/inbox' },
              ].map((i) => (
                <Command.Item key={i.href} onSelect={() => { router.push(i.href); setOpen(false) }} className="cursor-pointer px-4 py-2 text-sm data-[selected=true]:bg-neutral-900">
                  {i.label}
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  )
}