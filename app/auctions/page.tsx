'use client'

import { useEffect, useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { subscribeToAuctions, type Auction } from '@/lib/db'
import AuctionCard, { AuctionCardSkeleton } from '@/components/AuctionCard'

const CATEGORIES  = ['All', 'Electronics', 'Computers', 'Fashion', 'Luxury', 'Photography', 'Gaming']
const SORT_OPTIONS = [
  { value: 'ending',  label: 'Ending Soon' },
  { value: 'highest', label: 'Highest Bid' },
  { value: 'newest',  label: 'Newest First' },
  { value: 'lowest',  label: 'Lowest Starting Price' },
]

export default function AuctionsPage() {
  const [auctions,   setAuctions]   = useState<Auction[]>([])
  const [loading,    setLoading]    = useState(true)
  const [search,     setSearch]     = useState('')
  const [category,   setCategory]   = useState('All')
  const [sortBy,     setSortBy]     = useState('ending')
  const [maxPrice,   setMaxPrice]   = useState<number>(200000)
  const [showFilter, setShowFilter] = useState(false)
  const [showEnded,  setShowEnded]  = useState(false)

  useEffect(() => {
    const unsub = subscribeToAuctions(data => {
      setAuctions(data)
      setLoading(false)
    })
    return unsub
  }, [])

  const filtered = useMemo(() => {
    const now = Date.now()
    let list = [...auctions]

    // Active/ended filter
    if (!showEnded) list = list.filter(a => a.endTime.toMillis() > now)

    // Category
    if (category !== 'All') list = list.filter(a => a.category === category)

    // Max price
    list = list.filter(a => a.currentBid <= maxPrice)

    // Search
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(a =>
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q),
      )
    }

    // Sort
    switch (sortBy) {
      case 'highest': list.sort((a, b) => b.currentBid - a.currentBid); break
      case 'newest':  list.sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis()); break
      case 'lowest':  list.sort((a, b) => a.startingPrice - b.startingPrice); break
      default:        list.sort((a, b) => a.endTime.toMillis() - b.endTime.toMillis()); break
    }

    return list
  }, [auctions, category, sortBy, maxPrice, search, showEnded])

  return (
    <div className="min-h-screen bg-dark-900 pt-24 pb-20">
      <div className="section-wrap">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <p className="text-xs text-primary-400 uppercase tracking-widest font-semibold mb-2">All Items</p>
          <h1 className="text-4xl font-bold font-outfit text-white mb-1">Live Auctions</h1>
          <p className="text-white/40 text-sm">
            {loading ? 'Loading...' : `${filtered.length} item${filtered.length !== 1 ? 's' : ''} found`}
          </p>
        </motion.div>

        {/* ── Search + Filter bar ──────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          {/* Search */}
          <div className="relative flex-1">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search auctions..."
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-dark-700 border border-white/5 text-white placeholder-white/20 focus:outline-none focus:border-primary-500/50 text-sm transition-all"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white">
                <X size={14} />
              </button>
            )}
          </div>

          {/* Sort */}
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            className="px-4 py-3 rounded-xl bg-dark-700 border border-white/5 text-white text-sm focus:outline-none focus:border-primary-500/50 min-w-[160px]"
          >
            {SORT_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          {/* Filter toggle */}
          <button
            onClick={() => setShowFilter(v => !v)}
            className={`flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-medium transition-all ${showFilter ? 'bg-primary-600/20 border-primary-500/40 text-primary-300' : 'bg-dark-700 border-white/5 text-white/50 hover:text-white'}`}
          >
            <SlidersHorizontal size={16} /> Filters
          </button>
        </div>

        {/* ── Expandable filter panel ──────────────────────────────────────── */}
        {showFilter && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-6 p-5 rounded-2xl border border-white/5 bg-dark-700/60 space-y-5"
          >
            {/* Category pills */}
            <div>
              <p className="text-xs text-white/40 uppercase tracking-wider mb-3">Category</p>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map(c => (
                  <button
                    key={c}
                    onClick={() => setCategory(c)}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      category === c
                        ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/20'
                        : 'bg-white/5 text-white/50 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Max price */}
            <div>
              <p className="text-xs text-white/40 uppercase tracking-wider mb-3">
                Max Bid: <span className="text-accent-400 font-bold">₹{maxPrice.toLocaleString('en-IN')}</span>
              </p>
              <input
                type="range"
                min={1000}
                max={200000}
                step={1000}
                value={maxPrice}
                onChange={e => setMaxPrice(Number(e.target.value))}
                className="w-full accent-primary-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-white/20 mt-1">
                <span>₹1,000</span><span>₹2,00,000</span>
              </div>
            </div>

            {/* Show ended toggle */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowEnded(v => !v)}
                className={`relative w-10 h-5 rounded-full transition-colors ${showEnded ? 'bg-primary-600' : 'bg-white/10'}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${showEnded ? 'translate-x-5' : ''}`} />
              </button>
              <span className="text-sm text-white/50">Show ended auctions</span>
            </div>
          </motion.div>
        )}

        {/* ── Category pills (quick) ───────────────────────────────────────── */}
        {!showFilter && (
          <div className="flex gap-2 mb-8 overflow-x-auto pb-1 scrollbar-hide">
            {CATEGORIES.map(c => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  category === c
                    ? 'bg-primary-600 text-white'
                    : 'bg-white/5 text-white/50 hover:bg-white/10 hover:text-white'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        {/* ── Grid ─────────────────────────────────────────────────────────── */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array(6).fill(0).map((_, i) => <AuctionCardSkeleton key={i} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-24 text-center">
            <p className="text-5xl mb-4">🔍</p>
            <p className="text-white/50 font-semibold text-lg">No auctions match your filters</p>
            <p className="text-white/30 text-sm mt-2">Try adjusting your search or filters</p>
            <button
              onClick={() => { setSearch(''); setCategory('All'); setMaxPrice(200000) }}
              className="mt-6 px-6 py-2 rounded-xl bg-primary-600/20 border border-primary-500/30 text-primary-400 text-sm hover:bg-primary-600/30 transition-colors"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((a, i) => <AuctionCard key={a.id} auction={a} index={i} />)}
          </div>
        )}
      </div>
    </div>
  )
}
