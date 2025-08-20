import { redirect } from 'next/navigation'
export default function Index() { redirect('/today') }'use client'
import { useEffect, useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase-browser'
import { LogIn, LogOut, User } from 'lucide-react'
import Link from 'next/link'

export default function UserMenu() {
  const [email, setEmail] = useState<string | null>(null)

  useEffect(() => {
    const supa = supabaseBrowser()
    supa.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null))
    const { data: sub } = supa.auth.onAuthStateChange(() => {
      supa.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null))
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  async function signOut() {
    await supabaseBrowser().auth.signOut()
    location.reload()
  }

  if (!email) {
    return (
      <Link href="/sign-in" className="inline-flex items-center gap-2 rounded-lg border border-neutral-700 px-3 py-1.5 text-sm text-neutral-200 hover:bg-neutral-900">
        <LogIn className="h-4 w-4" /> Sign in
      </Link>
    )
  }

  return (
    <button onClick={signOut} className="inline-flex items-center gap-2 rounded-full border border-neutral-700 px-3 py-1.5 text-sm text-neutral-200 hover:bg-neutral-900">
      <User className="h-4 w-4" /> {email} <LogOut className="h-4 w-4" />
    </button>
  )
}