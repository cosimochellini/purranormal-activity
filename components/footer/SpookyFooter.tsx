import { SpookyLink } from '../common/SpookyLink'
import { Version } from './Version'

interface FooterLink {
  text: string
  to: '/new' | '/explore'
}

const footerLinks: FooterLink[] = [
  { text: 'New Haunting', to: '/new' },
  { text: 'Explore Archives', to: '/explore' },
] as const

export function SpookyFooter() {
  return (
    <footer className="w-full mt-20 py-6 border-t border-purple-800/30">
      <nav className="container mx-auto px-4">
        <ul className="flex flex-wrap items-center justify-center gap-6">
          {footerLinks.map((link) => (
            <li key={link.text}>
              <SpookyLink to={link.to}>{link.text}</SpookyLink>
            </li>
          ))}
        </ul>
        <Version />
      </nav>
    </footer>
  )
}
