import { NextRequest, NextResponse } from 'next/server'
export const dynamic = 'force-dynamic'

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

async function isAdmin(uid: string): Promise<boolean> {
  const adminOnly = process.env.NEXT_PUBLIC_ADMIN_ONLY === 'true'
  if (!adminOnly) return true
  const adminUids = (process.env.ADMIN_UIDS ?? '').split(',').map(s => s.trim())
  return adminUids.includes(uid)
}

export async function POST(req: NextRequest) {
  try {
    // ── 1. Auth ──────────────────────────────────────────────────────────────
    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const token = authHeader.slice(7)
    const user  = await verifyToken(token)
    if (!user) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    // ── 2. Admin check ────────────────────────────────────────────────────────
    const adminOk = await isAdmin(user.uid)
    if (!adminOk) {
      return NextResponse.json({ error: 'Forbidden — admin only' }, { status: 403 })
    }

    // ── 3. Parse body ─────────────────────────────────────────────────────────
    const body = await req.json()
    const { title, description, images, category, condition, startingPrice, endTimeMs } = body

    if (!title || !description || !images?.length || !category || !startingPrice || !endTimeMs) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    if (typeof startingPrice !== 'number' || startingPrice < 1) {
      return NextResponse.json({ error: 'Invalid starting price' }, { status: 400 })
    }
    if (endTimeMs <= Date.now()) {
      return NextResponse.json({ error: 'End time must be in the future' }, { status: 400 })
    }

    // ── 4. Lazy Firebase imports ──────────────────────────────────────────────
    const { db } = await import('@/lib/firebase')
    const { collection, addDoc, Timestamp, serverTimestamp } = await import('firebase/firestore')

    const id = await addDoc(collection(db, 'auctions'), {
      title,
      description,
      images,
      category,
      condition:      condition ?? 'Not specified',
      startingPrice,
      currentBid:     startingPrice,
      endTime:        Timestamp.fromMillis(endTimeMs),
      createdBy:      user.uid,
      createdByEmail: user.email,
      bids:           [],
      totalBids:      0,
      status:         'active',
      createdAt:      serverTimestamp(),
    })

    return NextResponse.json({ success: true, id: id.id }, { status: 201 })
  } catch (err) {
    console.error('[create-auction] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
