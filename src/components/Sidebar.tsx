'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { 
  LayoutDashboard, 
  UserPlus, 
  Calendar, 
  Rss, 
  LogOut, 
  User,
  Shield,
  Menu,
  X
} from 'lucide-react'

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    async function getUser() {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setUserEmail(user.email || 'BD Professional')
      }
    }
    getUser()
  }, [supabase])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.refresh()
    router.push('/login')
  }

  const navItems = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Capture Lead', href: '/leads/upload', icon: UserPlus },
    { name: 'Manage Events', href: '/events', icon: Calendar },
    { name: 'AI News Hub', href: '/news', icon: Rss },
  ]

  const toggleSidebar = () => setIsOpen(!isOpen)

  return (
    <>
      {/* Mobile Header */}
      <div className="lg:hidden w-full bg-slate-900/90 border-b border-slate-800 p-4 flex justify-between items-center fixed top-0 left-0 z-50 backdrop-blur-md">
        <Link href="/dashboard" className="flex items-center gap-2">
          <Shield className="w-6 h-6 text-indigo-400" />
          <span className="font-bold text-lg text-slate-100">Event Intel Hub</span>
        </Link>
        <button 
          onClick={toggleSidebar}
          className="p-2 border border-slate-800 rounded-lg bg-slate-950 text-slate-400 hover:text-indigo-400 cursor-pointer"
        >
          {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar Overlay for Mobile */}
      {isOpen && (
        <div 
          onClick={toggleSidebar}
          className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
        />
      )}

      {/* Main Sidebar Container */}
      <aside 
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 glass-panel border-r border-slate-900 flex flex-col justify-between p-6 transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } pt-20 lg:pt-6`}
      >
        {/* Brand Logo & Header */}
        <div className="space-y-6">
          <Link href="/dashboard" className="hidden lg:flex items-center gap-2.5 px-2">
            <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-slate-100 tracking-wide">Event Intelligence</h1>
              <p className="text-[10px] text-indigo-400 font-semibold tracking-wider uppercase">Portal</p>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-indigo-500/10 text-indigo-300 border-l-4 border-indigo-500 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.name}</span>
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Footer Account Section */}
        <div className="space-y-4 pt-6 border-t border-slate-900">
          <div className="flex items-center gap-3 px-2">
            <div className="p-2 bg-slate-900 border border-slate-800 rounded-xl text-slate-400 shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div className="overflow-hidden">
              <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">Account</p>
              <p className="text-xs text-slate-300 truncate" title={userEmail || ''}>
                {userEmail}
              </p>
            </div>
          </div>

          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 border border-slate-900 hover:border-rose-500/20 rounded-2xl text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-all duration-300 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>
    </>
  )
}
