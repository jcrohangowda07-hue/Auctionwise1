'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Gavel, Menu, X, Sun, Moon, LayoutDashboard,
  LogOut, LogIn, UserPlus, ChevronDown,
} from 'lucide-react'
import { useAuth } from './AuthProvider'
import { useTheme } from './ThemeProvider'
import { signOut } from '@/lib/auth'
import toast from 'react-hot-toast'

export default function Navbar() {
  const { user }       = useAuth()
  const { theme, toggle } = useTheme()
  const [scrolled,    setScrolled]    = useState(false)
  const [menuOpen,    setMenuOpen]    = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  async function handleLogout() {
    await signOut()
    toast.success('Logged out successfully')
    setUserMenuOpen(false)
  }

  const navLinks = [
    { href: '/',         label: 'Home' },
    ...(user ? [{ href: '/dashboard', label: 'My Bids' }] : []),
    { href: '/auctions', label: 'Auctions' },
  ]

  return (
    <nav className={`
      fixed top-0 left-0 right-0 z-50 transition-all duration-300
      ${scrolled
        ? 'bg-dark-800/95 backdrop-blur-xl border-b border-white/5 shadow-xl shadow-black/20'
        : 'bg-transparent'}
    `}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* ── Logo ──────────────────────────────────────────────────────── */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-lg shadow-primary-500/30 group-hover:shadow-primary-500/50 transition-all">
              <Gavel size={16} className="text-white" />
            </div>
            <span className="font-bold text-lg font-outfit bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent">
              Auction<span className="text-primary-400">Wise</span>
            </span>
          </Link>

          {/* ── Desktop nav ───────────────────────────────────────────────── */}
          <div className="hidden md:flex items-center gap-6">
            {navLinks.map(l => (
              <Link
                key={l.href}
                href={l.href}
                className="text-sm font-medium text-white/60 hover:text-white transition-colors"
              >
                {l.label}
              </Link>
            ))}

            {/* Theme toggle */}
            <button
              onClick={toggle}
              className="p-2 rounded-lg text-white/40 hover:text-white hover:bg-white/5 transition-all"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {/* Auth */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(v => !v)}
                  className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 text-sm transition-all"
                >
                  <div className="w-6 h-6 rounded-full bg-primary-600 flex items-center justify-center text-xs font-bold text-white">
                    {(user.displayName?.[0] ?? user.email?.[0] ?? '?').toUpperCase()}
                  </div>
                  <span className="max-w-[120px] truncate">{user.displayName ?? user.email}</span>
                  <ChevronDown size={14} className={`transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-2 w-44 rounded-xl bg-dark-600 border border-white/10 shadow-xl shadow-black/30 overflow-hidden"
                    >
                      <Link href="/dashboard" onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-3 text-sm text-white/70 hover:text-white hover:bg-white/5 transition-colors">
                        <LayoutDashboard size={15} /> Dashboard
                      </Link>
                      <button onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 transition-colors">
                        <LogOut size={15} /> Log Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login" className="flex items-center gap-1.5 text-sm font-medium text-white/60 hover:text-white transition-colors px-3 py-1.5">
                  <LogIn size={14} /> Log In
                </Link>
                <Link href="/signup" className="flex items-center gap-1.5 text-sm font-semibold bg-primary-600 hover:bg-primary-500 text-white px-4 py-1.5 rounded-xl transition-colors shadow-lg shadow-primary-500/20">
                  <UserPlus size={14} /> Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* ── Mobile menu btn ───────────────────────────────────────────── */}
          <button
            className="md:hidden p-2 rounded-lg text-white/60 hover:text-white"
            onClick={() => setMenuOpen(v => !v)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* ── Mobile menu ───────────────────────────────────────────────────── */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden overflow-hidden bg-dark-800/95 backdrop-blur-xl border-t border-white/5"
          >
            <div className="px-4 py-4 space-y-1">
              {navLinks.map(l => (
                <Link key={l.href} href={l.href} onClick={() => setMenuOpen(false)}
                  className="block py-2 px-3 rounded-lg text-sm text-white/60 hover:text-white hover:bg-white/5 transition-colors">
                  {l.label}
                </Link>
              ))}
              {user ? (
                <>
                  <Link href="/dashboard" onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 py-2 px-3 rounded-lg text-sm text-white/60 hover:text-white hover:bg-white/5 transition-colors">
                    <LayoutDashboard size={15} /> Dashboard
                  </Link>
                  <button onClick={handleLogout}
                    className="w-full flex items-center gap-2 py-2 px-3 rounded-lg text-sm text-red-400 hover:bg-red-500/10 transition-colors">
                    <LogOut size={15} /> Log Out
                  </button>
                </>
              ) : (
                <div className="flex gap-2 pt-2">
                  <Link href="/login" onClick={() => setMenuOpen(false)}
                    className="flex-1 text-center py-2 rounded-xl border border-white/10 text-sm text-white/60 hover:text-white hover:border-white/20 transition-colors">
                    Log In
                  </Link>
                  <Link href="/signup" onClick={() => setMenuOpen(false)}
                    className="flex-1 text-center py-2 rounded-xl bg-primary-600 text-sm text-white font-semibold hover:bg-primary-500 transition-colors">
                    Sign Up
                  </Link>
                </div>
              )}
              <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                <span className="text-xs text-white/30">Theme</span>
                <button onClick={toggle} className="flex items-center gap-1.5 text-xs text-white/50 hover:text-white transition-colors">
                  {theme === 'dark' ? <><Sun size={13} /> Light</> : <><Moon size={13} /> Dark</>}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}
