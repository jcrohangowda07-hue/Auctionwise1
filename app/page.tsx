'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { useAuth } from '@/components/AuthProvider'
import { ArrowRight, Shield, Zap, Trophy, TrendingUp, Users } from 'lucide-react'
import { subscribeToAuctions, type Auction } from '@/lib/db'
import AuctionCard, { AuctionCardSkeleton } from '@/components/AuctionCard'

// ── Floating orbs bg ──────────────────────────────────────────────────────────
function HeroBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-primary-600/20 blur-[120px]" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-accent-500/10 blur-[100px]" />
      <div className="absolute top-1/2 right-1/3 w-60 h-60 rounded-full bg-primary-800/20 blur-[80px]" />
      {/* Grid lines */}
      <div className="absolute inset-0 opacity-[0.04]"
        style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '64px 64px' }} />
    </div>
  )
}

const STATS = [
  { label: 'Active Auctions', value: '6+',   icon: Trophy },
  { label: 'Happy Bidders',   value: '1K+',  icon: Users },
  { label: 'Avg. Savings',    value: '40%',  icon: TrendingUp },
]

const HOW_IT_WORKS = [
  { step: '01', title: 'Browse Auctions', desc: 'Explore hundreds of verified items across multiple categories — electronics, luxury, fashion & more.' },
  { step: '02', title: 'Place Your Bid',  desc: 'Register for free and bid in seconds. Watch real-time updates as others compete for the same item.' },
  { step: '03', title: 'Win & Checkout',  desc: 'Highest bidder when the timer hits zero wins. Secure payment and fast delivery guaranteed.' },
]

export default function HomePage() {
  const { user } = useAuth()
  const [auctions, setAuctions] = useState<Auction[]>([])
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    const unsub = subscribeToAuctions(data => {
      setAuctions(data)
      setLoading(false)
    })
    return unsub
  }, [])

  const now      = Date.now()
  const active   = auctions.filter(a => a.endTime.toMillis() > now)
  const featured = [...active].sort((a, b) => (b.totalBids ?? 0) - (a.totalBids ?? 0)).slice(0, 3)
  const trending = [...active].sort((a, b) => a.endTime.toMillis() - b.endTime.toMillis()).slice(0, 3)

  return (
    <div className="min-h-screen bg-dark-900">

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
        <HeroBackground />
        <div className="relative section-wrap text-center py-24">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            {/* Badge */}
            <div className="inline-flex items-center gap-2 bg-primary-500/10 border border-primary-500/20 rounded-full px-4 py-1.5 mb-6">
              <Zap size={13} className="text-accent-400" />
              <span className="text-xs font-semibold text-primary-300 tracking-wider uppercase">Live Auctions • Real-Time Bidding</span>
            </div>

            {/* Headline */}
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold font-outfit leading-tight mb-6">
              <span className="gradient-text">Bid Smart,</span>
              <br />
              <span className="text-white">Win Big with </span>
              <span className="bg-gradient-to-r from-primary-400 to-accent-400 bg-clip-text text-transparent">AuctionWise</span>
            </h1>

            <p className="text-lg text-white/50 max-w-2xl mx-auto mb-10 leading-relaxed">
              India's most trusted real-time auction platform. Discover premium items, place live bids, and win incredible deals — all with complete transparency.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/auctions">
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex items-center gap-2 bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-500 hover:to-primary-400 text-white font-semibold px-8 py-4 rounded-2xl shadow-xl shadow-primary-500/30 transition-all text-base"
                >
                  Explore Auctions <ArrowRight size={18} />
                </motion.button>
              </Link>
              {!user && (
                <Link href="/signup">
                  <motion.button
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.97 }}
                    className="inline-flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white font-semibold px-8 py-4 rounded-2xl transition-all text-base backdrop-blur-sm"
                  >
                    Start for Free
                  </motion.button>
                </Link>
              )}
            </div>

            {/* Stats */}
            <div className="flex flex-wrap justify-center gap-8 mt-16">
              {STATS.map(({ label, value, icon: Icon }) => (
                <motion.div
                  key={label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="text-center"
                >
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <Icon size={16} className="text-primary-400" />
                    <span className="text-3xl font-bold font-outfit text-white">{value}</span>
                  </div>
                  <p className="text-xs text-white/40 uppercase tracking-widest">{label}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Featured Auctions ─────────────────────────────────────────────── */}
      <section className="py-20 section-wrap">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-xs text-primary-400 uppercase tracking-widest font-semibold mb-2">Top Picks</p>
            <h2 className="text-3xl font-bold font-outfit text-white">Featured Auctions</h2>
          </div>
          <Link href="/auctions" className="text-sm text-white/50 hover:text-primary-400 transition-colors flex items-center gap-1">
            View all <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading
            ? Array(3).fill(0).map((_, i) => <AuctionCardSkeleton key={i} />)
            : featured.length > 0
              ? featured.map((a, i) => <AuctionCard key={a.id} auction={a} index={i} />)
              : (
                <div className="col-span-3 text-center py-16">
                  <p className="text-white/30">No active auctions yet.</p>
                  <p className="text-white/20 text-sm mt-1">Seed the database to get started.</p>
                </div>
              )
          }
        </div>
      </section>

      {/* ── Trending (Ending Soon) ─────────────────────────────────────────── */}
      {trending.length > 0 && (
        <section className="py-20 section-wrap">
          <div className="flex items-end justify-between mb-10">
            <div>
              <p className="text-xs text-accent-400 uppercase tracking-widest font-semibold mb-2">⚡ Ending Soon</p>
              <h2 className="text-3xl font-bold font-outfit text-white">Trending Auctions</h2>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {trending.map((a, i) => <AuctionCard key={a.id} auction={a} index={i} />)}
          </div>
        </section>
      )}

      {/* ── How It Works ──────────────────────────────────────────────────── */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary-900/10 to-transparent pointer-events-none" />
        <div className="section-wrap relative">
          <div className="text-center mb-16">
            <p className="text-xs text-primary-400 uppercase tracking-widest font-semibold mb-2">Simple & Transparent</p>
            <h2 className="text-3xl font-bold font-outfit text-white">How It Works</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {HOW_IT_WORKS.map((item, i) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="relative p-8 rounded-2xl border border-white/5 bg-dark-700/50 backdrop-blur-sm"
              >
                <div className="text-6xl font-bold font-outfit text-primary-500/10 mb-4 leading-none">{item.step}</div>
                <h3 className="text-lg font-bold text-white mb-3">{item.title}</h3>
                <p className="text-sm text-white/40 leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Trust Banner ──────────────────────────────────────────────────── */}
      <section className="py-16 section-wrap">
        <div className="rounded-2xl border border-primary-500/20 bg-gradient-to-r from-primary-900/30 to-dark-700/50 backdrop-blur-sm p-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <Shield size={40} className="text-primary-400 shrink-0" />
            <div>
              <h3 className="text-xl font-bold text-white font-outfit">100% Secure & Transparent</h3>
              <p className="text-sm text-white/50 mt-1">All bids are recorded in real-time. No hidden fees, no shill bidding.</p>
            </div>
          </div>
          {!user && (
            <Link href="/signup">
              <motion.button
                whileHover={{ scale: 1.04 }}
                className="shrink-0 bg-primary-600 hover:bg-primary-500 text-white font-semibold px-8 py-3 rounded-xl transition-colors shadow-lg shadow-primary-500/20 text-sm"
              >
                Create Free Account
              </motion.button>
            </Link>
          )}
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────────────────── */}
      <footer className="border-t border-white/5 py-10 section-wrap">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-white/30">© 2025 AuctionWise. All rights reserved.</p>
          <div className="flex gap-6 text-sm text-white/30">
            <Link href="/auctions" className="hover:text-white/60 transition-colors">Auctions</Link>
            <Link href="/login"    className="hover:text-white/60 transition-colors">Login</Link>
            <Link href="/signup"   className="hover:text-white/60 transition-colors">Sign Up</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
