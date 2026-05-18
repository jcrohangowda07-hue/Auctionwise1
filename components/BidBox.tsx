'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Gavel, Loader2, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from './AuthProvider'
import { getIdToken } from '@/lib/auth'
import type { Auction } from '@/lib/db'

interface Props {
  auction:   Auction
  disabled?: boolean
}

export default function BidBox({ auction, disabled = false }: Props) {
  const { user }            = useAuth()
  const [amount, setAmount] = useState<string>('')
  const [loading, setLoading] = useState(false)

  const minBid = auction.currentBid + 1
  const isExpired = auction.endTime.toMillis() < Date.now()

  async function handleBid(e: React.FormEvent) {
    e.preventDefault()
    if (!user) {
      toast.error('Please log in to place a bid')
      return
    }

    const bidAmount = Number(amount)
    if (isNaN(bidAmount) || bidAmount < minBid) {
      toast.error(`Bid must be at least ₹${minBid.toLocaleString('en-IN')}`)
      return
    }

    setLoading(true)
    try {
      const token = await getIdToken()
      const res   = await fetch('/api/place-bid', {
        method:  'POST',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ auctionId: auction.id, amount: bidAmount }),
      })
      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error ?? 'Bid failed')
      } else {
        toast.success(`🎉 Bid of ₹${bidAmount.toLocaleString('en-IN')} placed!`)
        setAmount('')
      }
    } catch {
      toast.error('Network error — please try again')
    } finally {
      setLoading(false)
    }
  }

  if (isExpired || disabled) {
    return (
      <div className="rounded-2xl border border-white/5 bg-dark-600/60 p-5 text-center">
        <p className="text-white/50 font-semibold">⏱ This auction has ended</p>
        {auction.bids?.length > 0 && (
          <p className="text-accent-400 font-bold mt-1">
            Winning bid: ₹{auction.currentBid.toLocaleString('en-IN')}
          </p>
        )}
      </div>
    )
  }

  if (!user) {
    return (
      <div className="rounded-2xl border border-primary-500/20 bg-primary-500/5 p-5 text-center">
        <AlertCircle className="mx-auto mb-2 text-primary-400" size={24} />
        <p className="text-white/70 text-sm mb-3">Log in to place a bid on this item</p>
        <a href="/login" className="inline-block bg-primary-600 hover:bg-primary-500 text-white font-semibold px-6 py-2 rounded-xl transition-colors text-sm">
          Log In to Bid
        </a>
      </div>
    )
  }

  return (
    <motion.div
      className="rounded-2xl border border-primary-500/20 bg-dark-600/60 backdrop-blur-sm p-5"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <h3 className="font-semibold text-white mb-1">Place Your Bid</h3>
      <p className="text-xs text-white/40 mb-4">
        Minimum bid: <span className="text-accent-400 font-semibold">₹{minBid.toLocaleString('en-IN')}</span>
      </p>

      <form onSubmit={handleBid} className="space-y-3">
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-accent-400 font-bold text-sm">₹</span>
          <input
            type="number"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            min={minBid}
            step={100}
            placeholder={minBid.toLocaleString('en-IN')}
            className="
              w-full pl-8 pr-4 py-3 rounded-xl
              bg-dark-500/80 border border-white/10
              text-white placeholder-white/20
              focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/50
              transition-all text-sm font-mono
            "
            disabled={loading}
          />
        </div>

        {/* Quick bid buttons */}
        <div className="flex gap-2">
          {[500, 1000, 5000].map(add => (
            <button
              key={add}
              type="button"
              onClick={() => setAmount(String(minBid + add))}
              className="flex-1 py-1.5 rounded-lg text-xs font-semibold bg-white/5 hover:bg-primary-500/20 text-white/60 hover:text-primary-300 border border-white/5 hover:border-primary-500/30 transition-all"
            >
              +₹{add.toLocaleString('en-IN')}
            </button>
          ))}
        </div>

        <motion.button
          type="submit"
          disabled={loading}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="
            w-full py-3 rounded-xl font-bold text-sm
            bg-gradient-to-r from-primary-600 to-primary-500
            hover:from-primary-500 hover:to-primary-400
            text-white shadow-lg shadow-primary-500/20
            disabled:opacity-50 disabled:cursor-not-allowed
            transition-all duration-200 flex items-center justify-center gap-2
          "
        >
          {loading ? (
            <><Loader2 size={16} className="animate-spin" /> Placing Bid...</>
          ) : (
            <><Gavel size={16} /> Place Bid</>
          )}
        </motion.button>
      </form>
    </motion.div>
  )
}
