import { NextRequest, NextResponse } from 'next/server'
export const dynamic = 'force-dynamic'

// ── Lazy Firebase import to avoid build-time initialization ──────────────────
async function getFirebaseDb() {
  const { db } = await import('@/lib/firebase')
  return db
}

async function verifyToken(token: string): Promise<{ uid: string; email: string } | null> {
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${process.env.NEXT_PUBLIC_FIREBASE_API_KEY}`,
      {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ idToken: token }),
      },
    )
    const data = await res.json()
    if (!data.users?.[0]) return null
    return { uid: data.users[0].localId, email: data.users[0].email }
  } catch {
    return null
  }
}

export async function POST(req: NextRequest) {
  try {
    // ── 1. Auth ──────────────────────────────────────────────────────────────
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized — no token' }, { status: 401 })
    }
    const token = authHeader.slice(7)
    const user  = await verifyToken(token)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized — invalid token' }, { status: 401 })
    }

    // ── 2. Parse body ─────────────────────────────────────────────────────────
    const { auctionId, amount } = await req.json()
    if (!auctionId || typeof amount !== 'number') {
      return NextResponse.json({ error: 'Missing auctionId or amount' }, { status: 400 })
    }

    // ── 3. Lazy Firebase imports ──────────────────────────────────────────────
    const db = await getFirebaseDb()
    const { doc, getDoc, updateDoc, arrayUnion, increment, Timestamp } = await import('firebase/firestore')

    // ── 4. Fetch auction ──────────────────────────────────────────────────────
    const auctionRef  = doc(db, 'auctions', auctionId)
    const auctionSnap = await getDoc(auctionRef)
    if (!auctionSnap.exists()) {
      return NextResponse.json({ error: 'Auction not found' }, { status: 404 })
    }

    const auction = auctionSnap.data()

    // ── 5. Validate ───────────────────────────────────────────────────────────
    const now     = Timestamp.now()
    const endTime = auction.endTime as { toMillis: () => number }
    if (endTime.toMillis() <= now.toMillis()) {
      return NextResponse.json({ error: 'Auction has ended' }, { status: 400 })
    }
    if (amount <= auction.currentBid) {
      return NextResponse.json(
        { error: `Bid must exceed current bid of ₹${auction.currentBid.toLocaleString('en-IN')}` },
        { status: 400 },
      )
    }

    // ── 6. Mask email ─────────────────────────────────────────────────────────
    const emailParts = user.email.split('@')
    const masked     = `${emailParts[0][0]}***@${emailParts[1]}`

    // ── 7. Atomic Firestore update ────────────────────────────────────────────
    const newBid = {
      userId:    user.uid,
      userEmail: masked,
      amount,
      timestamp: Timestamp.now(),
    }

    await updateDoc(auctionRef, {
      currentBid: amount,
      totalBids:  increment(1),
      bids:       arrayUnion(newBid),
    })

    return NextResponse.json({ success: true, bid: newBid }, { status: 200 })
  } catch (err) {
    console.error('[place-bid] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
