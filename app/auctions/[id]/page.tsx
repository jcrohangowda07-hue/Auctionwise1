'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useParams, notFound } from 'next/navigation'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, Tag, Award, TrendingUp } from 'lucide-react'
import { subscribeToAuction, type Auction } from '@/lib/db'
import Timer from '@/components/Timer'
import BidBox from '@/components/BidBox'
import BidHistory from '@/components/BidHistory'
import { AuctionCardSkeleton } from '@/components/AuctionCard'
import { getIdToken } from '@/lib/auth'
import { useAuth } from '@/components/AuthProvider'

// ── Auto-bidder (demo) ────────────────────────────────────────────────────────
const FAKE_EMAILS = ['r***@gmail.com', 'p***@yahoo.com', 's***@outlook.com', 'v***@gmail.com']

function useAutoBidder(auction: Auction | null) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const { user } = useAuth()

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'true') return
    if (!auction || auction.endTime.toMillis() < Date.now()) return

    const schedule = () => {
      const delay = 15_000 + Math.random() * 30_000 // 15–45 sec
      timerRef.current = setTimeout(async () => {
        try {
          const minBid  = auction.currentBid + Math.floor(Math.random() * 3 + 1) * 100
          const token   = user ? await getIdToken() : null
          if (!token) { schedule(); return }
          await fetch('/api/place-bid', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body:    JSON.stringify({ auctionId: auction.id, amount: minBid }),
          })
        } catch { /* silent */ }
        schedule()
      }, delay)
    }
    schedule()
    return () => { if (timerRef.current) clearTimeout(timerRef.current) }
  }, [auction?.id, user]) // eslint-disable-line
}

export default function AuctionDetailPage() {
  const { id }                  = useParams<{ id: string }>()
  const [auction,  setAuction]  = useState<Auction | null | undefined>(undefined)
  const [imgIndex, setImgIndex] = useState(0)
  const [expired,  setExpired]  = useState(false)
  const [pulse,    setPulse]    = useState(false)
  const prevBid                 = useRef<number>(0)

  // Real-time subscription
  useEffect(() => {
    const unsub = subscribeToAuction(id, data => {
      setAuction(data)
      if (data && data.currentBid !== prevBid.current) {
        setPulse(true)
        setTimeout(() => setPulse(false), 1000)
        prevBid.current = data.currentBid
      }
    })
    return unsub
  }, [id])

  // Auto-bidder demo
  useAutoBidder(auction ?? null)

  const handleExpire = useCallback(() => setExpired(true), [])

  if (auction === undefined) {
    return (
      <div className="min-h-screen bg-dark-900 pt-28 section-wrap">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <AuctionCardSkeleton />
          <div className="space-y-4">
            {Array(4).fill(0).map((_, i) => (
              <div key={i} className="h-12 rounded-xl skeleton" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (auction === null) return notFound()

  const images   = auction.images ?? []
  const isEnded  = expired || auction.endTime.toMillis() < Date.now()
  const winner   = isEnded && auction.bids?.length > 0
    ? [...auction.bids].sort((a, b) => b.amount - a.amount)[0]
    : null

  return (
    <div className="min-h-screen bg-dark-900 pt-24 pb-20">
      <div className="section-wrap">

        {/* ── Breadcrumb ────────────────────────────────────────────────── */}
        <div className="flex items-center gap-2 text-xs text-white/30 mb-6">
          <a href="/auctions" className="hover:text-white/60 transition-colors">Auctions</a>
          <span>/</span>
          <span className="text-white/60 truncate max-w-xs">{auction.title}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">

          {/* ── Left: Images ─────────────────────────────────────────────── */}
          <div>
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-white/5 bg-dark-700">
              <AnimatePresence mode="wait">
                <motion.div
                  key={imgIndex}
                  initial={{ opacity: 0, scale: 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="absolute inset-0"
                >
                  <Image
                    src={images[imgIndex] ?? 'https://images.unsplash.com/photo-1612817288484-6f916006741a?w=800&q=80'}
                    alt={auction.title}
                    fill
                    className="object-cover"
                    priority
                    sizes="(max-width:1024px) 100vw, 50vw"
                  />
                </motion.div>
              </AnimatePresence>
              {/* Nav arrows */}
              {images.length > 1 && (
                <>
                  <button
                    onClick={() => setImgIndex(i => (i - 1 + images.length) % images.length)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/70 transition-all"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    onClick={() => setImgIndex(i => (i + 1) % images.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/70 transition-all"
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnails */}
            {images.length > 1 && (
              <div className="flex gap-2 mt-3">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setImgIndex(i)}
                    className={`relative w-16 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                      imgIndex === i ? 'border-primary-500' : 'border-white/5 opacity-50 hover:opacity-80'
                    }`}
                  >
                    <Image src={img} alt="" fill className="object-cover" sizes="64px" />
                  </button>
                ))}
              </div>
            )}

            {/* Description */}
            <div className="mt-6 p-5 rounded-2xl border border-white/5 bg-dark-700/60">
              <h3 className="font-semibold text-white mb-3 text-sm uppercase tracking-wider">Description</h3>
              <p className="text-sm text-white/50 leading-relaxed">{auction.description}</p>

              <div className="mt-4 pt-4 border-t border-white/5 grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2 text-xs text-white/40">
                  <Tag size={13} className="text-primary-400" />
                  <span>{auction.category}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-white/40">
                  <Award size={13} className="text-accent-400" />
                  <span>{auction.condition}</span>
                </div>
              </div>
            </div>
          </div>

          {/* ── Right: Bid panel ─────────────────────────────────────────── */}
          <div className="space-y-5">
            {/* Title & category */}
            <div>
              <span className="text-xs font-semibold text-primary-400 uppercase tracking-wider">{auction.category}</span>
              <h1 className="text-2xl sm:text-3xl font-bold font-outfit text-white mt-1 leading-snug">
                {auction.title}
              </h1>
            </div>

            {/* Current bid */}
            <motion.div
              animate={pulse ? { scale: [1, 1.03, 1], backgroundColor: ['rgba(124,58,237,0.05)', 'rgba(124,58,237,0.2)', 'rgba(124,58,237,0.05)'] } : {}}
              className="rounded-2xl border border-white/5 bg-dark-700/60 p-5"
            >
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-xs text-white/40 uppercase tracking-wider mb-1">Current Bid</p>
                  <p className="text-4xl font-bold font-outfit text-accent-400">
                    ₹{auction.currentBid.toLocaleString('en-IN')}
                  </p>
                  <p className="text-xs text-white/30 mt-1">
                    Started at ₹{auction.startingPrice.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1 text-primary-400 text-sm font-semibold mb-1">
                    <TrendingUp size={14} />
                    {auction.totalBids ?? 0} bids
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Timer */}
            <div className="rounded-2xl border border-white/5 bg-dark-700/60 p-5">
              <p className="text-xs text-white/40 uppercase tracking-wider mb-3">Time Remaining</p>
              {isEnded ? (
                <p className="text-red-400 font-bold">⏱ Auction Ended</p>
              ) : (
                <Timer endTime={auction.endTime} onExpire={handleExpire} />
              )}
            </div>

            {/* Winner banner */}
            {winner && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="rounded-2xl border border-accent-500/30 bg-accent-500/10 p-5 text-center"
              >
                <p className="text-2xl mb-1">🏆</p>
                <p className="font-bold text-accent-400">Auction Ended!</p>
                <p className="text-sm text-white/50 mt-1">
                  Won by <span className="font-mono text-white/70">{winner.userEmail}</span>
                </p>
                <p className="text-xl font-bold text-accent-400 mt-1">
                  ₹{winner.amount.toLocaleString('en-IN')}
                </p>
              </motion.div>
            )}

            {/* BidBox */}
            {!isEnded && <BidBox auction={auction} />}

            {/* Bid History */}
            <BidHistory bids={auction.bids ?? []} />
          </div>
        </div>
      </div>
    </div>
  )
}
