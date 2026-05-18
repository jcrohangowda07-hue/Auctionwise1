'use client'

import { useEffect, useState } from 'react'
import { Timestamp } from 'firebase/firestore'

interface TimeLeft {
  days:    number
  hours:   number
  minutes: number
  seconds: number
  total:   number
}

function calcTimeLeft(endTime: Timestamp): TimeLeft {
  const total   = endTime.toMillis() - Date.now()
  if (total <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, total: 0 }
  const days    = Math.floor(total / 86_400_000)
  const hours   = Math.floor((total % 86_400_000) / 3_600_000)
  const minutes = Math.floor((total % 3_600_000)  / 60_000)
  const seconds = Math.floor((total % 60_000)      / 1_000)
  return { days, hours, minutes, seconds, total }
}

interface TimerProps {
  endTime:  Timestamp
  compact?: boolean   // compact = single line, e.g. for cards
  onExpire?: () => void
}

export default function Timer({ endTime, compact = false, onExpire }: TimerProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(calcTimeLeft(endTime))
  const [fired,    setFired]    = useState(false)

  useEffect(() => {
    const id = setInterval(() => {
      const tl = calcTimeLeft(endTime)
      setTimeLeft(tl)
      if (tl.total <= 0 && !fired) {
        setFired(true)
        onExpire?.()
      }
    }, 1000)
    return () => clearInterval(id)
  }, [endTime, fired, onExpire])

  const isExpired  = timeLeft.total <= 0
  const isUrgent   = timeLeft.total > 0 && timeLeft.total < 60_000

  if (isExpired) {
    return (
      <span className={`font-bold uppercase tracking-wider ${compact ? 'text-xs' : 'text-sm'} text-red-500`}>
        ⏱ Ended
      </span>
    )
  }

  // ── Compact (card) view ────────────────────────────────────────────────────
  if (compact) {
    const label = timeLeft.days > 0
      ? `${timeLeft.days}d ${String(timeLeft.hours).padStart(2,'0')}h ${String(timeLeft.minutes).padStart(2,'0')}m`
      : `${String(timeLeft.hours).padStart(2,'0')}:${String(timeLeft.minutes).padStart(2,'0')}:${String(timeLeft.seconds).padStart(2,'0')}`
    return (
      <span className={`font-mono text-xs font-semibold ${isUrgent ? 'text-red-400 animate-pulse' : 'text-accent-400'}`}>
        ⏱ {label}
      </span>
    )
  }

  // ── Full (detail page) view ────────────────────────────────────────────────
  const blocks = [
    { label: 'Days',    value: timeLeft.days },
    { label: 'Hours',   value: timeLeft.hours },
    { label: 'Minutes', value: timeLeft.minutes },
    { label: 'Seconds', value: timeLeft.seconds },
  ]

  return (
    <div className="flex gap-3">
      {blocks.map(({ label, value }) => (
        <div key={label} className={`
          flex flex-col items-center justify-center
          w-16 h-16 rounded-xl border
          ${isUrgent
            ? 'border-red-500/50 bg-red-500/10 text-red-400'
            : 'border-primary-500/30 bg-primary-500/10 text-primary-300'}
        `}>
          <span className="text-xl font-bold font-mono leading-none">
            {String(value).padStart(2, '0')}
          </span>
          <span className="text-[9px] uppercase tracking-widest opacity-70 mt-0.5">
            {label}
          </span>
        </div>
      ))}
    </div>
  )
}
