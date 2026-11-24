
import { useState, type ReactNode } from 'react'
import { Activity, Check, Copy, LoaderCircle, Shield, Terminal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Button } from './ui/button'
import { clock, displayError, statusLabels, type Workshop } from '../lib/workshop'
import { useNow } from '../hooks/use-now'

export function Brand({ to = '/' }: { to?: string }) {
  return <Link to={to} className="brand"><span className="brand-icon"><Shield size={18} aria-hidden /></span><span>TRUFFLEHOG<span className="brand-divider"> / </span><b>ESCAPE ROOM</b></span></Link>
}

export function PageFooter() {
  return <footer className="footer"><span>Hochschule Heilbronn · Wirtschaftsinformatik</span><span>Fallstudie Entwicklungswerkzeuge</span></footer>
}

export function Loading({ label = 'Workshop wird geladen …' }: { label?: string }) {
  return <div className="notice loading" role="status"><LoaderCircle size={18} className="spinner" aria-hidden /> {label}</div>
}

export function ErrorNotice({ error }: { error: unknown }) {
  return error ? <p className="notice error" role="alert">{displayError(error)}</p> : null
}

export function Timer({ session, received, compact = false }: { session: Workshop; received: number; compact?: boolean }) {
  const now = useNow()
  const remaining = Math.max(0, session.remainingSeconds - (session.status === 'running' ? Math.max(0, Math.floor((now - received) / 1000)) : 0))
  const warning = session.status === 'running' && remaining <= 300
  return <section className={compact ? 'timer timer-compact' : 'timer'} aria-label="Workshop-Timer">
    <span className="eyebrow"><Activity size={14} aria-hidden /> {statusLabels[session.status]}</span>
    <strong className={warning ? 'timer-warning' : undefined}>{clock(remaining)}</strong>
    <span className={warning ? 'muted warning-label' : 'muted'}>{warning ? 'Noch höchstens 5 Min.' : 'Verbleibende Zeit'}</span>
  </section>
}

export function Progress({ value, max = 7, label = 'Missionsfortschritt' }: { value: number; max?: number; label?: string }) {
  return <div className="progress" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
    <motion.div initial={false} animate={{ width: (value / max) * 100 + '%' }} transition={{ duration: 0.35 }} />
  </div>
}

export function Command({ children, title = 'Terminal' }: { children: string; title?: string }) {
  return <div className="command"><div className="command-head"><span><Terminal size={15} aria-hidden /> {title}</span><CopyButton value={children} /></div>
    <motion.pre initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}><code>{children}</code></motion.pre></div>
}

export function CopyButton({ value, label = 'Kopieren' }: { value: string; label?: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  return <Button type="button" variant="ghost" size="small" onClick={async () => {
    try {
      await navigator.clipboard.writeText(value)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }}>{status === 'copied' ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
    {status === 'copied' ? 'Kopiert' : status === 'failed' ? 'Manuell kopieren' : label}
  </Button>
}

export function Shell({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return <><a className="skip-link" href="#content">Zum Inhalt</a><header className="topbar"><Brand /><nav aria-label="Hauptnavigation">{right}</nav></header>
    <main id="content" className="page">{children}</main><PageFooter /></>
}

