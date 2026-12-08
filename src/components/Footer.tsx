
import { Github, Linkedin, Mail } from 'lucide-react'
import { LINKS, NAV } from '../config'

export default function Footer({ base = '' }: { base?: string }) {
  const email = 'devopscloudbootcamp8@gmail.com'

  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-3">

        {/* Bootcamp Information */}
        <div>
          <p className="font-bold">
            Hackathon to DevOps &amp; Cloud Engineering Bootcamp
          </p>

          <p className="mt-2 text-sm text-white/70">
            36 days of practical learning: hackathon, product development, DevOps and cloud engineering.
          </p>
        </div>

        {/* Quick Links */}
        <nav aria-label="Footer">
          <p className="mb-3 font-semibold">Quick links</p>

          <ul className="space-y-2 text-sm text-white/70">
            {NAV.map(([label, href]) => (
              <li key={href}>
                <a
                  className="hover:text-cyan"
                  href={base + href}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Company Contact */}
        <div>
          <p className="mb-3 font-semibold">Contact Us</p>

          <a
            href={`mailto:${email}`}
            className="flex items-center gap-2 text-sm text-white/70 hover:text-cyan"
          >
            <Mail size={18} />
            {email}
          </a>

          <div className="mt-3 flex gap-3">
            {LINKS.linkedin && (
              <a
                aria-label="LinkedIn"
                href={LINKS.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-cyan"
              >
                <Linkedin size={20} />
              </a>
            )}

            {LINKS.github && (
              <a
                aria-label="GitHub"
                href={LINKS.github}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-cyan"
              >
                <Github size={20} />
              </a>
            )}
          </div>
        </div>

      </div>

      {/* Copyright */}
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/60">
        <a href="/privacy.html" className="hover:text-cyan">
          Privacy Policy
        </a>

        {' · '}

        <a href="/terms.html" className="hover:text-cyan">
          Terms
        </a>

        <p className="mt-2">
          © {new Date().getFullYear()} Hackathon to DevOps &amp; Cloud Bootcamp. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
