import { NextRequest, NextResponse } from 'next/server'
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const snap = await getDocs(collection(db, 'auctions'))
    let count = 0
    for (const d of snap.docs) {
      const data = d.data()
      if (data.images && data.images.length > 0) {
        const firstImg = data.images[0]
        const newImages = [firstImg]
        await updateDoc(doc(db, 'auctions', d.id), { images: newImages })
        count++
      }
    }
    return NextResponse.json({ success: true, count })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
