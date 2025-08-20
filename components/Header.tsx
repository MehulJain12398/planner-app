'use client'
import TaskQuickAdd from '@/components/TaskQuickAdd'
import CommandK from '@/components/CommandK'
import UserMenu from '@/components/UserMenu'
import { ensureProfileWithTZ } from '@/lib/db/profile'
import { useEffect } from 'react'

export default function Header() {
  useEffect(() => { ensureProfileWithTZ().catch(() => {}) }, [])
  return (
    <div className="flex h-14 items-center justify-between px-4">
      <div className="text-sm text-neutral-500">Use ⌘K to search • Press "q" for quick add</div>
      <div className="flex items-center gap-3">
        <TaskQuickAdd />
        <CommandK />
        <UserMenu />
      </div>
    </div>
  )
}