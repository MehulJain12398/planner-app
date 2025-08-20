'use client'
import { useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase-browser'
import { toast } from 'sonner'

export default function SignIn() {
  const [email, setEmail] = useState('')
  async function sendLink() {
    const supa = supabaseBrowser()
    const { error } = await supa.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${location.origin}/today` },
    })
    if (error) toast.error(error.message)
    else toast.success('Check your email for a magic link')
  }
  return (
    <div className="mx-auto mt-24 max-w-sm space-y-3">
      <h1 className="text-xl font-semibold">Sign in</h1>
      <input className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      <button onClick={sendLink} className="w-full rounded-lg bg-sky-600 px-3 py-2 text-sm">Send magic link</button>
    </div>
  )
}