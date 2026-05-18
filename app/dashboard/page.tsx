'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { motion } from 'framer-motion'
import {
  LayoutDashboard, Gavel, PlusCircle, Trophy, Clock,
  TrendingUp, ChevronRight, Loader2, X,
} from 'lucide-react'
import { useAuth } from '@/components/AuthProvider'
import { subscribeToAuctions, type Auction } from '@/lib/db'
import Timer from '@/components/Timer'
import toast from 'react-hot-toast'
import { getIdToken } from '@/lib/auth'

// ── Mini auction row ─────────────────────────────────────────────────────────
function AuctionRow({ auction, myBid }: { auction: Auction; myBid?: number }) {
  const img      = auction.images?.[0]
  const isEnded  = auction.endTime.toMillis() < Date.now()
  const isWinner = isEnded && myBid && auction.currentBid === myBid
  const isLeading = !isEnded && myBid && auction.currentBid === myBid

  return (
    <Link href={`/auctions/${auction.id}`}>
      <div className="flex items-center gap-4 p-4 rounded-xl border border-white/5 bg-dark-700/40 hover:bg-dark-600/60 hover:border-white/10 transition-all group">
        {img && (
          <div className="relative w-14 h-14 rounded-lg overflow-hidden shrink-0">
            <Image src={img} alt={auction.title} fill className="object-cover" sizes="56px" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm text-white truncate group-hover:text-primary-300 transition-colors">
            {auction.title}
          </h3>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-xs text-accent-400 font-bold font-mono">
              ₹{auction.currentBid.toLocaleString('en-IN')}
            </span>
            {isEnded ? (
              <span className="text-xs text-red-400">Ended</span>
            ) : (
              <Timer endTime={auction.endTime} compact />
            )}
          </div>
        </div>
        <div className="text-right shrink-0">
          {isWinner && <span className="text-xs font-bold text-accent-400">🏆 Won</span>}
          {isLeading && <span className="text-xs font-bold text-green-400">↑ Leading</span>}
          {myBid && !isWinner && isEnded && auction.currentBid !== myBid && (
            <span className="text-xs text-red-400">Outbid</span>
          )}
          <ChevronRight size={14} className="text-white/20 group-hover:text-white/50 mt-1 ml-auto" />
        </div>
      </div>
    </Link>
  )
}

// ── Create auction modal ──────────────────────────────────────────────────────
function CreateAuctionModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    title:         '',
    description:   '',
    category:      'Electronics',
    condition:     'Like New',
    startingPrice: '',
    images:        '',
    durationDays:  '3',
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const token = await getIdToken()
      const endTimeMs = Date.now() + Number(form.durationDays) * 86_400_000
      const res = await fetch('/api/create-auction', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          title:         form.title,
          description:   form.description,
          category:      form.category,
          condition:     form.condition,
          startingPrice: Number(form.startingPrice),
          images:        form.images.split('\n').map(s => s.trim()).filter(Boolean),
          endTimeMs,
        }),
      })
      const data = await res.json()
      if (!res.ok) toast.error(data.error ?? 'Failed')
      else { toast.success('Auction created!'); onCreated(); onClose() }
    } catch { toast.error('Network error') }
    finally { setLoading(false) }
  }

  const set = (k: string, v: string) => setForm(prev => ({ ...prev, [k]: v }))

  const inputCls = "w-full px-4 py-2.5 rounded-xl bg-dark-600 border border-white/5 text-white text-sm focus:outline-none focus:border-primary-500/50 placeholder-white/20 transition-all"

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-lg bg-dark-700 rounded-2xl border border-white/10 shadow-2xl overflow-y-auto max-h-[90vh]"
      >
        <div className="flex items-center justify-between p-6 border-b border-white/5">
          <h2 className="font-bold text-white font-outfit">Create Auction</h2>
          <button onClick={onClose} className="text-white/40 hover:text-white transition-colors"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs text-white/40 mb-1.5 uppercase tracking-wider">Title *</label>
            <input required value={form.title} onChange={e => set('title', e.target.value)} placeholder="iPhone 14 Pro" className={inputCls} />
          </div>
          <div>
            <label className="block text-xs text-white/40 mb-1.5 uppercase tracking-wider">Description *</label>
            <textarea required value={form.description} onChange={e => set('description', e.target.value)} rows={3} placeholder="Describe the item..." className={inputCls + ' resize-none'} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-white/40 mb-1.5 uppercase tracking-wider">Category</label>
              <select value={form.category} onChange={e => set('category', e.target.value)} className={inputCls}>
                {['Electronics','Computers','Fashion','Luxury','Photography','Gaming','Other'].map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-white/40 mb-1.5 uppercase tracking-wider">Condition</label>
              <select value={form.condition} onChange={e => set('condition', e.target.value)} className={inputCls}>
                {['Brand New','Like New','Excellent','Good','Fair'].map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-white/40 mb-1.5 uppercase tracking-wider">Starting Price (₹) *</label>
              <input required type="number" min={1} value={form.startingPrice} onChange={e => set('startingPrice', e.target.value)} placeholder="5000" className={inputCls} />
            </div>
            <div>
              <label className="block text-xs text-white/40 mb-1.5 uppercase tracking-wider">Duration (days)</label>
              <select value={form.durationDays} onChange={e => set('durationDays', e.target.value)} className={inputCls}>
                {['1','2','3','5','7','14'].map(d => <option key={d} value={d}>{d} day{Number(d) > 1 ? 's' : ''}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-white/40 mb-1.5 uppercase tracking-wider">Image URLs (one per line)</label>
            <textarea value={form.images} onChange={e => set('images', e.target.value)} rows={3} placeholder="https://images.unsplash.com/..." className={inputCls + ' resize-none font-mono text-xs'} />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-primary-600 hover:bg-primary-500 text-white font-semibold text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? <><Loader2 size={16} className="animate-spin" /> Creating...</> : <><PlusCircle size={16} /> Create Auction</>}
          </button>
        </form>
      </motion.div>
    </div>
  )
}

// ── Dashboard page ────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()

  const [myAuctions, setMyAuctions]     = useState<Auction[]>([])
  const [bidAuctions, setBidAuctions]   = useState<Auction[]>([])
  const [dataLoading, setDataLoading]   = useState(true)
  const [showCreate, setShowCreate]     = useState(false)
  const [activeTab, setActiveTab]       = useState<'bids' | 'auctions'>('bids')

  // Redirect if not authed
  useEffect(() => {
    if (!authLoading && !user) router.replace('/login')
  }, [user, authLoading, router])

  useEffect(() => {
    if (!user) return
    setDataLoading(true)
    const unsub = subscribeToAuctions((all) => {
      const mine = all.filter(a => a.createdBy === user.uid)
      const bidded = all.filter(a => a.bids?.some(b => b.userId === user.uid))
      
      // Sort mine by createdAt desc
      mine.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
      
      setMyAuctions(mine)
      setBidAuctions(bidded)
      setDataLoading(false)
    })
    return unsub
  }, [user])

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-dark-900 flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-primary-400" />
      </div>
    )
  }

  const now         = Date.now()
  const activeBids  = bidAuctions.filter(a => a.endTime.toMillis() > now)
  const wonBids     = bidAuctions.filter(a => {
    if (a.endTime.toMillis() > now) return false
    const top = [...(a.bids ?? [])].sort((x, y) => y.amount - x.amount)[0]
    return top?.userId === user.uid
  })
  const lostBids    = bidAuctions.filter(a => {
    if (a.endTime.toMillis() > now) return false
    const top = [...(a.bids ?? [])].sort((x, y) => y.amount - x.amount)[0]
    return top?.userId !== user.uid
  })

  const stats = [
    { label: 'Active Bids',      value: activeBids.length,       icon: TrendingUp, color: 'text-primary-400' },
    { label: 'Auctions Won',     value: wonBids.length,          icon: Trophy,     color: 'text-accent-400' },
    { label: 'My Auctions',      value: myAuctions.length,       icon: Gavel,      color: 'text-green-400' },
    { label: 'Total Bids Placed',value: bidAuctions.reduce((s, a) => s + (a.bids?.filter(b => b.userId === user.uid).length ?? 0), 0), icon: Clock, color: 'text-blue-400' },
  ]

  return (
    <div className="min-h-screen bg-dark-900 pt-24 pb-20">
      {showCreate && (
        <CreateAuctionModal onClose={() => setShowCreate(false)} onCreated={() => {}} />
      )}

      <div className="section-wrap">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-600/20 flex items-center justify-center">
              <LayoutDashboard size={20} className="text-primary-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold font-outfit text-white">Dashboard</h1>
              <p className="text-xs text-white/40">{user.displayName ?? user.email}</p>
            </div>
          </div>
          <motion.button
            whileHover={{ scale: 1.04 }}
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white font-semibold px-5 py-2.5 rounded-xl text-sm shadow-lg shadow-primary-500/20 transition-colors"
          >
            <PlusCircle size={16} /> Create Auction
          </motion.button>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          {stats.map(({ label, value, icon: Icon, color }, i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
              className="p-5 rounded-2xl border border-white/5 bg-dark-700/60 backdrop-blur-sm"
            >
              <div className={`${color} mb-3`}><Icon size={22} /></div>
              <p className="text-2xl font-bold font-outfit text-white">{value}</p>
              <p className="text-xs text-white/40 mt-0.5">{label}</p>
            </motion.div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-dark-700/60 rounded-xl p-1 mb-6 w-fit">
          {(['bids', 'auctions'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all capitalize ${
                activeTab === tab
                  ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/20'
                  : 'text-white/40 hover:text-white'
              }`}
            >
              {tab === 'bids' ? 'My Bids' : 'My Auctions'}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {dataLoading ? (
          <div className="space-y-3">
            {Array(4).fill(0).map((_, i) => (
              <div key={i} className="h-20 rounded-xl skeleton" />
            ))}
          </div>
        ) : activeTab === 'bids' ? (
          <div className="space-y-6">
            {activeBids.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-white/60 uppercase tracking-wider mb-3">Active Bids ({activeBids.length})</h2>
                <div className="space-y-2">
                  {activeBids.map(a => {
                    const myBid = [...(a.bids ?? [])].filter(b => b.userId === user.uid).sort((x, y) => y.amount - x.amount)[0]
                    return <AuctionRow key={a.id} auction={a} myBid={myBid?.amount} />
                  })}
                </div>
              </div>
            )}
            {wonBids.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-accent-400 uppercase tracking-wider mb-3">🏆 Won ({wonBids.length})</h2>
                <div className="space-y-2">
                  {wonBids.map(a => {
                    const myBid = [...(a.bids ?? [])].filter(b => b.userId === user.uid).sort((x, y) => y.amount - x.amount)[0]
                    return <AuctionRow key={a.id} auction={a} myBid={myBid?.amount} />
                  })}
                </div>
              </div>
            )}
            {lostBids.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-red-400/70 uppercase tracking-wider mb-3">Outbid ({lostBids.length})</h2>
                <div className="space-y-2">
                  {lostBids.map(a => {
                    const myBid = [...(a.bids ?? [])].filter(b => b.userId === user.uid).sort((x, y) => y.amount - x.amount)[0]
                    return <AuctionRow key={a.id} auction={a} myBid={myBid?.amount} />
                  })}
                </div>
              </div>
            )}
            {bidAuctions.length === 0 && (
              <div className="py-16 text-center">
                <Gavel size={36} className="mx-auto mb-4 text-white/10" />
                <p className="text-white/30">You haven't placed any bids yet.</p>
                <Link href="/auctions" className="inline-block mt-4 px-6 py-2 rounded-xl bg-primary-600/20 border border-primary-500/30 text-primary-400 text-sm hover:bg-primary-600/30 transition-colors">
                  Browse Auctions
                </Link>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {myAuctions.length === 0 ? (
              <div className="py-16 text-center">
                <PlusCircle size={36} className="mx-auto mb-4 text-white/10" />
                <p className="text-white/30">You haven't created any auctions.</p>
                <button onClick={() => setShowCreate(true)} className="inline-block mt-4 px-6 py-2 rounded-xl bg-primary-600/20 border border-primary-500/30 text-primary-400 text-sm hover:bg-primary-600/30 transition-colors">
                  Create Your First Auction
                </button>
              </div>
            ) : (
              myAuctions.map(a => <AuctionRow key={a.id} auction={a} />)
            )}
          </div>
        )}
      </div>
    </div>
  )
}
