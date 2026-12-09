import { useState } from 'react'
import { Menu, X, Terminal } from 'lucide-react'
import { NAV } from '../config'
import { RegisterButton } from './ui'
import { useRegistered } from '../lib/registration'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const registered = useRegistered()
  const links: readonly (readonly [string, string])[] = registered ? [...NAV, ['My Profile', '/profile']] : NAV
  return (
    <header className="ph-nav sticky top-0 z-50 border-b bg-white/95 backdrop-blur">
      <nav className="mx-auto flex h-[70px] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6" aria-label="Main">
        <a href="#top" className="flex items-center gap-2 font-bold text-navy">
          <span className="ph-brandmark grid h-10 w-10 shrink-0 place-items-center rounded-xl"><Terminal size={18} /></span>
          <span className="hidden min-[375px]:inline max-w-[10rem] text-xs leading-tight sm:text-sm">Hackathon to DevOps <span className="block font-medium text-muted">&amp; Cloud Bootcamp</span></span>
        </a>
        <ul className="hidden items-center gap-4 text-[13px] font-medium text-muted xl:flex">
          {links.map(([l, h]) => <li key={h}><a className="hover:text-brand" href={h}>{l}</a></li>)}
        </ul>
        <div className="flex items-center gap-2">
          <RegisterButton paidLabel="Pay & Book Seat" className="!px-3 !py-2 text-xs whitespace-nowrap sm:!px-4 sm:text-sm" />
          <button className="rounded-lg p-2 xl:hidden" onClick={() => setOpen(!open)}
            aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? 'Close menu' : 'Open menu'}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </nav>
      {open && (
        <ul id="mobile-menu" className="border-t border-soft bg-white px-4 pb-4 xl:hidden">
          {links.map(([l, h]) => (
            <li key={h}><a onClick={() => setOpen(false)} href={h} className="block py-3 font-medium text-navy">{l}</a></li>
          ))}
        </ul>
      )}
    </header>
  )
}
