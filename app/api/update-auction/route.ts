import { NextRequest, NextResponse } from 'next/server'
export const dynamic = 'force-dynamic'

// One-time utility: update a specific auction's images by title match
export async function POST(req: NextRequest) {
  const secret = req.headers.get('x-seed-secret')
  if (!secret || secret !== process.env.SEED_SECRET) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const { db } = await import('@/lib/firebase')
    const {
      collection, getDocs, query, where, updateDoc, doc,
    } = await import('firebase/firestore')

    const body = await req.json()
    const { titleContains, images } = body

    if (!titleContains || !images) {
      return NextResponse.json({ error: 'Missing titleContains or images' }, { status: 400 })
    }

    const auctionsRef = collection(db, 'auctions')
    const snap = await getDocs(auctionsRef)

    const matches: string[] = []
    for (const d of snap.docs) {
      const data = d.data()
      if (data.title?.toLowerCase().includes(titleContains.toLowerCase())) {
        await updateDoc(doc(db, 'auctions', d.id), { images })
        matches.push(d.id)
      }
    }

    return NextResponse.json({ success: true, updated: matches })
  } catch (err) {
    console.error('[update-auction] Error:', err)
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
