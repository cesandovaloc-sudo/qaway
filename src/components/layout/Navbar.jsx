import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, ChevronDown } from 'lucide-react'
import { WHATSAPP_LINK } from '@/data/navigation'
import { getAuthUser } from '@/config/auth'
import { isPublicPathAllowed, isRouteEnabled } from '@/config/siteVisibility'
import { useRecordingMode } from '@/config/recordingMode'
import { NAV_LINKS, V2_ROUTES } from '@/pages/14-web-v2/config/routes'

const NavbarVariantContext = createContext('light')
const NavbarSetVariantContext = createContext(() => { })

export function NavbarProvider({ children }) {
  const [variant, setVariant] = useState('light')
  return (
    <NavbarVariantContext.Provider value={variant}>
      <NavbarSetVariantContext.Provider value={setVariant}>
        {children}
      </NavbarSetVariantContext.Provider>
    </NavbarVariantContext.Provider>
  )
}

export function useSetNavbarVariant(variant) {
  const setVariant = useContext(NavbarSetVariantContext)
  useEffect(() => {
    setVariant(variant)
    return () => setVariant('light')
  }, [variant, setVariant])
}

const variantStyles = {
  light: {
    headerScrolled: 'bg-white/95 border-[#20201f]/10 backdrop-blur-md',
    headerInitial: 'bg-white border-transparent',
    link: 'text-[#292927]/80 hover:text-[#292927]',
    linkActive: 'text-[var(--qw2-primary,#0057ff)]',
    logo: 'text-[#20201f]',
    cta: 'bg-[var(--qw2-primary,#0057ff)] text-white shadow-[0_14px_36px_rgba(0,87,255,0.22)] hover:bg-[var(--qw2-primary-hover,#0046d5)] rounded-[10px]',
    menuBtn: 'text-[#292927]',
    mobileBg: 'bg-white border-[#20201f]/10',
    mobileLink: 'text-[#292927]',
  },
  dark: {
    headerScrolled: 'bg-[#111]/95 border-white/10 backdrop-blur-md',
    headerInitial: 'bg-[#111] border-transparent',
    link: 'text-gray-300 hover:text-white',
    linkActive: 'text-[var(--qw2-primary,#0057ff)]',
    logo: 'text-white',
    cta: 'bg-white text-black shadow-[0_14px_36px_rgba(0,0,0,0.2)] hover:bg-[var(--qw2-primary,#0057ff)] hover:text-white rounded-[10px]',
    menuBtn: 'text-white',
    mobileBg: 'bg-[#111] border-white/10',
    mobileLink: 'text-white/72',
  },
  transparent: {
    headerScrolled: 'bg-white/95 border-[#20201f]/10 backdrop-blur-md',
    headerInitial: 'bg-transparent border-transparent',
    link: 'text-[#292927]/80 hover:text-[#292927]',
    linkActive: 'text-[var(--qw2-primary,#0057ff)]',
    logo: 'text-[#20201f]',
    cta: 'bg-[var(--qw2-primary,#0057ff)] text-white shadow-[0_14px_36px_rgba(0,87,255,0.22)] hover:bg-[var(--qw2-primary-hover,#0046d5)] rounded-[10px]',
    menuBtn: 'text-[#292927]',
    mobileBg: 'bg-white border-[#20201f]/10',
    mobileLink: 'text-[#292927]',
  },
  brand: {
    headerScrolled: 'bg-white/95 border-[#20201f]/10 backdrop-blur-md',
    headerInitial: 'bg-white border-[#20201f]/10',
    link: 'text-[#292927]/80 hover:text-[#292927]',
    linkActive: 'text-[var(--qw2-primary,#0057ff)]',
    logo: 'text-[#20201f]',
    cta: 'bg-[var(--qw2-primary,#0057ff)] text-white shadow-[0_14px_36px_rgba(0,87,255,0.22)] hover:bg-[var(--qw2-primary-hover,#0046d5)] rounded-[10px]',
    menuBtn: 'text-[#292927]',
    mobileBg: 'bg-white border-[#20201f]/10',
    mobileLink: 'text-[#292927]',
  },
}

const stripQueryAndHash = (path) => (typeof path === 'string' ? path.split(/[?#]/)[0] : '')

export default function Navbar({ variant: explicitVariant, links = NAV_LINKS }) {
  const contextVariant = useContext(NavbarVariantContext)
  const location = useLocation()

  // Resolución síncrona inmediata en el primer render frame (evita destello blanco en /proyectos y /hub)
  const isTransparentHero =
    location.pathname === '/proyectos' ||
    location.pathname === '/proyectos/' ||
    location.pathname === '/hub' ||
    location.pathname === '/hub/'
  const variant = explicitVariant || (isTransparentHero ? 'transparent' : contextVariant)

  // Visor / reader pages hide the global Navbar for immersive experience
  // Rutas de auth Academy sin navbar (evita el salto visual entre acceder/registro).
  const isAccederRoute =
    location.pathname === '/academy/app/acceder' ||
    location.pathname === '/academy/app/acceder/' ||
    location.pathname === '/academy/app/registro' ||
    location.pathname === '/academy/app/registro/' ||
    location.pathname === '/academy/app/recuperar' ||
    location.pathname === '/academy/app/recuperar/'

  if (isAccederRoute || variant === 'hidden') return null

  const isProjectDock = variant === 'project-dock'
  const styles = variantStyles[variant] || variantStyles.light

  // Sesión para dropdowns (solo visual; la seguridad real es RLS + ProtectedRoute).
  const [logged, setLogged] = useState(() => Boolean(getAuthUser()))
  useEffect(() => {
    const refresh = () => setLogged(Boolean(getAuthUser()))
    refresh()
    window.addEventListener('qaway-auth-change', refresh)
    window.addEventListener('storage', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      window.removeEventListener('qaway-auth-change', refresh)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [location.pathname])

  const navLinks = useMemo(() => {
    const visibleLinks = links
      .filter((link) => {
        if (link.key && !isRouteEnabled(link.key)) return false
        return isPublicPathAllowed(stripQueryAndHash(link.path))
      })
      .map((link) => {
        if (!Array.isArray(link.items) || link.items.length === 0) return link
        const visibleItems = link.items.filter((subItem) =>
          subItem.external ? true : isPublicPathAllowed(stripQueryAndHash(subItem.path))
        )
        return { ...link, items: visibleItems }
      })

    if (!logged) return visibleLinks
    return visibleLinks.map((link) => {
      if (link.key !== 'academy' || !Array.isArray(link.items)) return link
      return {
        ...link,
        items: link.items.map((item) =>
          item.label === 'Acceder'
            ? { label: 'Mi panel', path: '/academy/app/panel', newTab: true }
            : item
        ),
      }
    })
  }, [links, logged])

  const [menuOpen, setMenuOpen] = useState(false)
  const [expandedMobileKey, setExpandedMobileKey] = useState(null)
  const [headerVisible, setHeaderVisible] = useState(!isProjectDock)
  const [scrolled, setScrolled] = useState(false)
  const menuContainerRef = useRef(null)
  const lastScrollY = useRef(0)
  const isNavigatingRef = useRef(isProjectDock)
  useRecordingMode()

  useEffect(() => {
    if (isProjectDock) {
      isNavigatingRef.current = true
      setHeaderVisible(false)
      setScrolled(false)
      lastScrollY.current = 0
      const timer = setTimeout(() => {
        isNavigatingRef.current = false
        lastScrollY.current = window.scrollY
      }, 120)
      return () => clearTimeout(timer)
    }
  }, [location.pathname, isProjectDock])

  useEffect(() => {
    let ticking = false
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentY = window.scrollY
          const threshold = isProjectDock ? 80 : 20
          setScrolled(currentY > threshold)

          if (isProjectDock) {
            if (isNavigatingRef.current) {
              setHeaderVisible(false)
              setScrolled(false)
              lastScrollY.current = window.scrollY
              ticking = false
              return
            }
            // Solo se muestra al hacer scroll HACIA ABAJO y superando el threshold
            // Al hacer scroll hacia arriba o al retornar al inicio, se oculta inmediatamente
            if (currentY > lastScrollY.current && currentY > threshold) {
              setHeaderVisible(true)
            } else if (currentY < lastScrollY.current || currentY <= threshold) {
              setHeaderVisible(false)
            }
          } else {
            if (currentY > lastScrollY.current && currentY > 50) {
              setHeaderVisible(false) // Ocultar al bajar
            } else {
              setHeaderVisible(true)  // Mostrar al subir
            }
          }

          lastScrollY.current = currentY
          ticking = false
        })
        ticking = true
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [isProjectDock])

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  // Cerrar menú al hacer clic o toque en cualquier parte fuera del menú
  useEffect(() => {
    if (!menuOpen) return
    const handleOutsideClick = (event) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(event.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('pointerdown', handleOutsideClick)
    return () => document.removeEventListener('pointerdown', handleOutsideClick)
  }, [menuOpen])

  const isActive = (path) => {
    if (path === '/blog') return location.pathname.startsWith('/blog')
    return location.pathname === path || location.pathname.startsWith(path + '/')
  }

  const isTransparentInitial = variant === 'transparent' && !scrolled

  const logoClass = isTransparentInitial ? 'text-white' : styles.logo
  const logoAccentClass = isTransparentInitial ? 'text-white' : 'text-[var(--qw2-primary,#0057ff)]'
  const linkClass = isTransparentInitial ? 'text-white/85 hover:text-white' : styles.link
  const linkActiveClass = isTransparentInitial ? 'text-white font-bold' : styles.linkActive
  const activeLineBg = isTransparentInitial ? 'after:bg-white' : 'after:bg-[var(--qw2-primary,#0057ff)]'
  const ctaClass = isTransparentInitial ? 'bg-white text-[var(--qw2-primary,#0057ff)] shadow-[0_12px_28px_rgba(0,0,0,0.14)] hover:bg-zinc-100' : styles.cta
  const menuBtnClass = isTransparentInitial ? 'text-white' : styles.menuBtn

  const isHeaderShown = isProjectDock ? (scrolled && headerVisible) : headerVisible

  // Ocultar barra superior 'project-dock' para no tapar el navbar de los proyectos
  if (isProjectDock) return null

  return (
    <>
      <header
        ref={menuContainerRef}
        className={`fixed inset-x-0 top-0 z-50 h-20 border-b transition-[transform,background-color,border-color] duration-300 ${isHeaderShown ? 'translate-y-0' : '-translate-y-full'
          } ${scrolled ? styles.headerScrolled : styles.headerInitial} ${scrolled ? 'backdrop-blur-md' : 'backdrop-blur-none'
          }`}
      >
        {isProjectDock ? (
          <div className="mx-auto flex h-full max-w-[96rem] items-center justify-between px-6 sm:px-10 lg:px-14">
            <Link
              to="/proyectos"
              className="qw-dock-shimmer-btn"
              aria-label="Volver a Proyectos"
            >
              <span>← Volver a Proyectos</span>
            </Link>
          </div>
        ) : (
          <div className="mx-auto flex h-full max-w-[96rem] items-center justify-between px-6 sm:px-10 lg:px-14">
            <div className="flex items-center gap-4 sm:gap-6">
              <Link
                to={V2_ROUTES.home}
                aria-label="Ir al inicio de Qaway Lab"
                className={`text-xl font-semibold tracking-[-0.055em] transition-colors duration-200 ${logoClass}`}
              >
                Qaway <span className={`transition-colors duration-200 ${logoAccentClass}`}>Lab</span>
              </Link>
            </div>

            <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-5 lg:flex xl:gap-7">
              {navLinks.map((link) => (
                <div key={link.key} className="group relative flex h-full items-center">
                  <Link
                    to={link.path}
                    className={`relative inline-flex items-center gap-1 whitespace-nowrap py-2 text-[10px] font-bold uppercase tracking-widest transition-colors duration-200 after:absolute after:left-1/2 after:-translate-x-1/2 after:w-[calc(100%-0.5rem)] after:-bottom-[28px] after:h-[1.5px] after:origin-center after:scale-x-0 after:transition-transform after:duration-200 ${isActive(link.path)
                        ? `${linkActiveClass} after:scale-x-100 ${activeLineBg}`
                        : `${linkClass} hover:after:scale-x-100 ${activeLineBg}`
                      }`}
                  >
                    <span>{link.label}</span>
                    {link.items && link.items.length > 0 && (
                      <ChevronDown
                        size={13}
                        className="transition-transform duration-200 group-hover:rotate-180"
                      />
                    )}
                  </Link>
                  {link.items && link.items.length > 0 && (
                    <div className="invisible absolute left-1/2 top-full -translate-x-1/2 pt-1 opacity-0 transition-all duration-200 group-hover:visible group-hover:opacity-100">
                      <div
                        className={`flex min-w-[200px] flex-col rounded-[12px] border p-2 shadow-[0_14px_34px_rgba(15,23,42,0.12)] ${
                          variant === 'dark'
                            ? 'border-white/10 bg-[#111]'
                            : 'border-[var(--qw2-border-light,#e2e8f0)] bg-white'
                        }`}
                      >
                        {link.items.map(subItem => (
                          subItem.external ? (
                            <a
                              key={subItem.label}
                              href={subItem.path}
                              className={`block px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider rounded-[6px] transition-colors ${styles.link}`}
                            >
                              {subItem.label}
                            </a>
                          ) : (
                            <Link
                              key={subItem.label}
                              to={subItem.path}
                              target={subItem.newTab ? '_blank' : undefined}
                              rel={subItem.newTab ? 'noopener noreferrer' : undefined}
                              className={`block px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider rounded-[6px] transition-colors ${isActive(subItem.path) ? styles.linkActive : styles.link}`}
                            >
                              {subItem.label}
                            </Link>
                          )
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </nav>

            <div className="flex items-center gap-4">
              <a
                href={WHATSAPP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className={`hidden min-h-12 rounded-[10px] px-5 py-3 text-[0.84rem] font-semibold transition-all duration-200 active:translate-y-px sm:inline-flex ${ctaClass}`}
              >
                Cuéntanos tu proyecto
              </a>

              <button
                type="button"
                aria-label={menuOpen ? 'Cerrar navegacion' : 'Abrir navegacion'}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((current) => !current)}
                className={`lg:hidden transition-colors duration-200 ${menuBtnClass}`}
              >
                <Menu size={22} />
              </button>
            </div>
          </div>
        )}

        {!isProjectDock && (
          <AnimatePresence>
            {menuOpen && (
              <motion.nav
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className={`relative z-30 border-b ${styles.mobileBg} px-6 py-5 lg:hidden`}
              >
              <div className="flex flex-col">
                {navLinks.map((link) => {
                  const hasItems = link.items && link.items.length > 0
                  const isExpanded = expandedMobileKey === link.key
                  return (
                    <div key={link.key} className="border-b border-[#20201f]/10 last:border-b-0">
                      <div className="flex items-center justify-between">
                        {hasItems ? (
                          <button
                            type="button"
                            onClick={() => setExpandedMobileKey(isExpanded ? null : link.key)}
                            aria-expanded={isExpanded}
                            className={`flex flex-1 items-center justify-between py-3 text-left text-xs font-bold uppercase tracking-[0.14em] ${styles.mobileLink}`}
                          >
                            <span>{link.label}</span>
                            <ChevronDown
                              size={15}
                              className={`text-zinc-400 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                            />
                          </button>
                        ) : (
                          <Link
                            to={link.path}
                            onClick={() => setMenuOpen(false)}
                            className={`block flex-1 py-3 text-xs font-bold uppercase tracking-[0.14em] ${styles.mobileLink}`}
                          >
                            {link.label}
                          </Link>
                        )}
                      </div>
                      {hasItems && isExpanded && (
                        <div className="mb-2 flex flex-col gap-0.5 pl-3">
                          {link.items.map(subItem => (
                            subItem.external ? (
                              <a
                                key={subItem.label}
                                href={subItem.path}
                                onClick={() => setMenuOpen(false)}
                                className={`block border-l-2 border-[var(--qw2-primary,#0057ff)]/25 py-2.5 pl-3 text-xs font-semibold transition-colors ${styles.mobileLink} opacity-80 hover:opacity-100`}
                              >
                                {subItem.label}
                              </a>
                            ) : (
                              <Link
                                key={subItem.label}
                                to={subItem.path}
                                target={subItem.newTab ? '_blank' : undefined}
                                rel={subItem.newTab ? 'noopener noreferrer' : undefined}
                                onClick={() => setMenuOpen(false)}
                                className={`block border-l-2 border-[var(--qw2-primary,#0057ff)]/25 py-2.5 pl-3 text-xs font-semibold transition-colors ${
                                  isActive(subItem.path)
                                    ? styles.linkActive
                                    : `${styles.mobileLink} opacity-80 hover:opacity-100`
                                }`}
                              >
                                {subItem.label}
                              </Link>
                            )
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
                <a
                  href={WHATSAPP_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex justify-center rounded-[6px] bg-[var(--qw2-primary,#0057ff)] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white"
                >
                  Cuentanos tu proyecto
                </a>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      )}
      </header>

      {/* Backdrop blur independiente de pantalla completa vía Portal */}
      {menuOpen &&
        createPortal(
          <div
            onClick={() => setMenuOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 40,
              width: '100vw',
              height: '100vh',
              backdropFilter: 'blur(5px)',
              WebkitBackdropFilter: 'blur(5px)',
              backgroundColor: 'rgba(0, 0, 0, 0.25)',
            }}
            className="lg:hidden"
          />,
          document.body
        )}
    </>
  )
}
