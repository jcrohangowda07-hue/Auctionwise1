'use client'

import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { TrendingUp, Clock } from 'lucide-react'
import type { Bid } from '@/lib/db'
import { Timestamp } from 'firebase/firestore'

interface Props {
  bids: Bid[]
}

function formatTimestamp(ts: Timestamp) {
  const d = ts.toDate()
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export default function BidHistory({ bids }: Props) {
  const listRef   = useRef<HTMLDivElement>(null)
  const prevCount = useRef(0)

  // Sort newest first
  const sorted = [...bids].sort(
    (a, b) => b.timestamp.toMillis() - a.timestamp.toMillis()
  )

  // Auto-scroll on new bid
  useEffect(() => {
    if (bids.length > prevCount.current && listRef.current) {
      listRef.current.scrollTop = 0
    }
    prevCount.current = bids.length
  }, [bids.length])

  if (sorted.length === 0) {
    return (
      <div className="rounded-xl border border-white/5 bg-dark-600/40 p-6 text-center">
        <TrendingUp size={28} className="mx-auto mb-2 text-white/20" />
        <p className="text-white/40 text-sm">No bids yet — be the first!</p>
      </div>
    )
  }

  return (
    <div
      ref={listRef}
      className="rounded-xl border border-white/5 bg-dark-600/40 overflow-y-auto"
      style={{ maxHeight: 320 }}
    >
      <div className="sticky top-0 px-4 py-2 border-b border-white/5 bg-dark-600/80 backdrop-blur-sm flex items-center justify-between">
        <span className="text-xs font-semibold text-white/60 uppercase tracking-wider">Bid History</span>
        <span className="text-xs text-accent-400 font-bold">{sorted.length} bids</span>
      </div>
      <AnimatePresence initial={false}>
        {sorted.map((bid, i) => (
          <motion.div
            key={`${bid.userId}-${bid.timestamp.toMillis()}`}
            initial={{ opacity: 0, x: -20, backgroundColor: 'rgba(124,58,237,0.3)' }}
            animate={{ opacity: 1, x: 0, backgroundColor: 'rgba(0,0,0,0)' }}
            transition={{ duration: 0.5 }}
            className={`
              flex items-center justify-between px-4 py-3
              border-b border-white/5 last:border-0
              ${i === 0 ? 'bg-primary-500/5' : ''}
            `}
          >
            <div className="flex items-center gap-3">
              {/* Avatar initial */}
              <div className="w-7 h-7 rounded-full bg-primary-600/40 flex items-center justify-center text-xs font-bold text-primary-300 shrink-0">
                {bid.userEmail[0]?.toUpperCase()}
              </div>
              <div>
                <p className="text-xs font-mono text-white/70">{bid.userEmail}</p>
                <div className="flex items-center gap-1 text-[10px] text-white/30 mt-0.5">
                  <Clock size={9} />
                  {formatTimestamp(bid.timestamp)}
                </div>
              </div>
            </div>
            <div className="text-right">
              <p className={`font-bold text-sm font-mono ${i === 0 ? 'text-accent-400' : 'text-white/60'}`}>
                ₹{bid.amount.toLocaleString('en-IN')}
              </p>
              {i === 0 && <p className="text-[10px] text-primary-400 font-semibold">Highest</p>}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
