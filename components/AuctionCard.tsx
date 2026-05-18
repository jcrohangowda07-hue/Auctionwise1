'use client'

import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { TrendingUp, Tag } from 'lucide-react'
import type { Auction } from '@/lib/db'
import Timer from './Timer'

const CATEGORY_COLORS: Record<string, string> = {
  Electronics:  'bg-blue-500/20 text-blue-300',
  Computers:    'bg-cyan-500/20 text-cyan-300',
  Fashion:      'bg-pink-500/20 text-pink-300',
  Luxury:       'bg-amber-500/20 text-amber-300',
  Photography:  'bg-green-500/20 text-green-300',
  Gaming:       'bg-purple-500/20 text-purple-300',
}

interface Props {
  auction: Auction
  index?:  number
}

export default function AuctionCard({ auction, index = 0 }: Props) {
  const img         = auction.images?.[0] ?? 'https://images.unsplash.com/photo-1612817288484-6f916006741a?w=800&q=80'
  const catColor    = CATEGORY_COLORS[auction.category] ?? 'bg-gray-500/20 text-gray-300'
  const isExpired   = auction.endTime.toMillis() < Date.now()
  const bidCount    = auction.totalBids ?? 0
  const priceDiff   = auction.currentBid - auction.startingPrice
  const isHot       = bidCount > 3 || priceDiff > 5000

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.08 }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
    >
      <Link href={`/auctions/${auction.id}`} className="block group">
        <div className={`
          relative rounded-2xl overflow-hidden
          border border-white/5 bg-dark-700
          dark:bg-dark-700 bg-white
          shadow-lg shadow-black/20
          hover:border-primary-500/40 hover:shadow-primary-500/10
          transition-all duration-300
        `}>
          {/* ── Image ─────────────────────────────────────────────────────── */}
          <div className="relative h-52 overflow-hidden bg-dark-600">
            <Image
              src={img}
              alt={auction.title}
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              sizes="(max-width:768px) 100vw, (max-width:1200px) 50vw, 33vw"
            />
            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-dark-800/80 via-transparent to-transparent" />

            {/* Hot badge */}
            {isHot && !isExpired && (
              <div className="absolute top-3 left-3 flex items-center gap-1 bg-accent-500/90 text-black text-[10px] font-bold px-2 py-0.5 rounded-full">
                <TrendingUp size={10} /> HOT
              </div>
            )}

            {/* Expired overlay */}
            {isExpired && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <span className="text-white font-bold text-sm tracking-widest uppercase">Ended</span>
              </div>
            )}

            {/* Timer top-right */}
            {!isExpired && (
              <div className="absolute top-3 right-3 bg-black/70 backdrop-blur-sm rounded-lg px-2 py-1">
                <Timer endTime={auction.endTime} compact />
              </div>
            )}
          </div>

          {/* ── Body ──────────────────────────────────────────────────────── */}
          <div className="p-4">
            {/* Category */}
            <div className="flex items-center gap-2 mb-2">
              <span className={`inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${catColor}`}>
                <Tag size={9} />
                {auction.category}
              </span>
              <span className="text-xs text-white/30 dark:text-white/30 text-gray-500">
                {auction.condition}
              </span>
            </div>

            {/* Title */}
            <h3 className="font-semibold text-sm leading-snug line-clamp-2 text-white dark:text-white text-gray-900 mb-3 group-hover:text-primary-300 transition-colors">
              {auction.title}
            </h3>

            {/* Price row */}
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[10px] text-white/40 dark:text-white/40 text-gray-500 uppercase tracking-wider mb-0.5">
                  Current Bid
                </p>
                <p className="text-lg font-bold text-accent-400 font-outfit">
                  ₹{auction.currentBid.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-white/40 dark:text-white/40 text-gray-500 uppercase tracking-wider mb-0.5">
                  {bidCount} bid{bidCount !== 1 ? 's' : ''}
                </p>
                <p className="text-xs text-white/30 dark:text-white/30 text-gray-400 line-through">
                  ₹{auction.startingPrice.toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            {/* CTA */}
            <div className={`
              mt-4 w-full py-2 rounded-lg text-center text-xs font-semibold tracking-wide
              transition-all duration-200
              ${isExpired
                ? 'bg-white/5 text-white/30 cursor-not-allowed'
                : 'bg-primary-600/80 text-white group-hover:bg-primary-500 group-hover:shadow-lg group-hover:shadow-primary-500/30'}
            `}>
              {isExpired ? 'Auction Ended' : 'Place Bid →'}
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}

// ── Skeleton ──────────────────────────────────────────────────────────────────
export function AuctionCardSkeleton() {
  return (
    <div className="rounded-2xl overflow-hidden border border-white/5 bg-dark-700 animate-pulse">
      <div className="h-52 bg-dark-600" />
      <div className="p-4 space-y-3">
        <div className="h-3 w-20 bg-dark-500 rounded" />
        <div className="h-4 w-3/4 bg-dark-500 rounded" />
        <div className="h-4 w-1/2 bg-dark-500 rounded" />
        <div className="h-8 bg-dark-500 rounded-lg mt-4" />
      </div>
    </div>
  )
}
