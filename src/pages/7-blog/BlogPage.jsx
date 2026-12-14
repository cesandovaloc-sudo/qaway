import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, Calendar, Clock, Newspaper, Search } from 'lucide-react'
import { supabase } from '@/config/supabase'
import { articles as fallbackArticles } from './data/articles'
// Shell compartido de la web: vive en 14-web-v2/shared y se importa por alias
// absoluto para que el path fisico del shell no acople a las paginas.
import WebV2Layout from '@/pages/14-web-v2/shared/WebV2Layout'
import { WebH1, WebCardTitle, WebLead } from '@/pages/14-web-v2/shared/WebTypography'
import { V2_ROUTES } from '@/pages/14-web-v2/config/routes'

const BLOG_CATEGORIES = [
  { key: 'todas', label: 'Todas' },
  { key: 'inteligencia-artificial', label: 'I. Artificial' },
  { key: 'productividad', label: 'Productividad' },
  { key: 'marketing', label: 'Marketing' },
  { key: 'diseno-branding', label: 'Diseño' },
  { key: 'automatizacion', label: 'Automatización' },
]

function normalizeCategory(raw) {
  return String(raw || 'marketing')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
}

const BLOG_CACHE_KEY = 'qaway_blog_articles_cache'

function readCachedArticles() {
  try {
    const raw = localStorage.getItem(BLOG_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null
  } catch {
    return null
  }
}

export default function BlogPage() {
  const { category } = useParams()
  const [activeCategory, setActiveCategory] = useState(category || 'todas')
  const [searchQuery, setSearchQuery] = useState('')
  const [initialCache] = useState(() => readCachedArticles())
  const [articlesList, setArticlesList] = useState(() => initialCache ?? [])
  const [isLoading, setIsLoading] = useState(() => !initialCache)

  useEffect(() => {
    setActiveCategory(category || 'todas')
  }, [category])

  useEffect(() => {
    let active = true
    async function loadPosts() {
      try {
        let { data, error } = await supabase
          .from('web_blog_articulos')
          .select('*')
          .eq('status', 'publicado')
          .order('published_at', { ascending: false })

        if (error || !data || data.length === 0) {
          const res = await supabase
            .from('web_blog_articulos')
            .select('*')
            .eq('public', true)
            .order('published_at', { ascending: false })
          if (!res.error && res.data && res.data.length > 0) {
            data = res.data
            error = null
          }
        }

        if (!active) return

        if (!error && data && data.length > 0) {
          const mapped = data.map((item) => ({
            id: item.slug || item.id,
            category: normalizeCategory(item.category),
            categoryLabel: item.category || item.category_label || 'General',
            formatLabel: item.format_label || 'Guía',
            title: item.title,
            excerpt: item.excerpt || '',
            date: item.published_at
              ? new Date(item.published_at).toLocaleDateString('es-ES', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })
              : item.date || 'Reciente',
            readTime: item.reading_time ? `${item.reading_time} min` : item.read_time || '4 min',
            image:
              item.cover_url ||
              item.image ||
              item.cover_image ||
              'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=800',
          }))
          const hasChanged =
            !initialCache || JSON.stringify(mapped) !== JSON.stringify(initialCache)
          if (hasChanged) {
            setArticlesList(mapped)
          }
          try {
            localStorage.setItem(BLOG_CACHE_KEY, JSON.stringify(mapped))
          } catch {
            /* ignore storage quota */
          }
        } else if (!initialCache) {
          setArticlesList(fallbackArticles.filter((a) => a.public !== false))
        }
      } catch {
        if (active && !initialCache) {
          setArticlesList(fallbackArticles.filter((a) => a.public !== false))
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }
    loadPosts()
    return () => {
      active = false
    }
  }, [initialCache])

  const filtered = articlesList.filter((item) => {
    const matchCategory = activeCategory === 'todas' || item.category === activeCategory
    const q = searchQuery.trim().toLowerCase()
    const matchSearch =
      !q ||
      (item.title && item.title.toLowerCase().includes(q)) ||
      (item.excerpt && item.excerpt.toLowerCase().includes(q)) ||
      (item.categoryLabel && item.categoryLabel.toLowerCase().includes(q))
    return matchCategory && matchSearch
  })

  return (
    <WebV2Layout>
      {/* HERO EDITORIAL */}
      <section className="border-b border-slate-200/75 bg-white pt-28 pb-14 lg:pt-36 lg:pb-16">
        <div className="mx-auto max-w-[1200px] px-6 text-center">
          <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--qw2-primary)]/20 bg-[var(--qw2-primary-soft)] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--qw2-primary)]">
            <Newspaper size={13} />
            <span>BLOG & GUÍAS PRÁCTICAS</span>
          </span>
          <WebH1 compact className="mx-auto max-w-3xl text-[var(--qw2-text-primary)]">
            Blog<span className="text-[var(--qw2-primary)]">.</span>
          </WebH1>
          <WebLead className="mx-auto mb-8 max-w-2xl text-[var(--qw2-text-secondary)]">
            Artículos sobre inteligencia artificial aplicada, productividad operativa, diseño web y automatización para negocios.
          </WebLead>

          <div className="relative mx-auto max-w-md">
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--qw2-text-muted)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar guías, temas o herramientas..."
              aria-label="Buscar artículos del blog"
              className="h-12 w-full rounded-full border border-[var(--qw2-border-light)] bg-[var(--qw2-bg-light)] pl-11 pr-4 text-[14px] text-[var(--qw2-text-primary)] outline-none transition-colors focus:border-[var(--qw2-primary)] focus:bg-white"
            />
          </div>
        </div>
      </section>

      {/* FILTROS + GRILLA DE ARTÍCULOS (max-w-[1330px]) */}
      <section className="bg-[var(--qw2-bg-light)] py-12 lg:py-16">
        <div className="mx-auto max-w-[1330px] px-6">
          <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {BLOG_CATEGORIES.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.key)
                    if (cat.key === 'todas') setSearchQuery('')
                  }}
                  className={`qw2-filter-btn ${activeCategory === cat.key ? 'is-active' : ''}`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            <span className="text-xs font-medium text-[var(--qw2-text-muted)]">
              {isLoading ? 'Cargando artículos...' : `${filtered.length} ${filtered.length === 1 ? 'artículo' : 'artículos'}`}
            </span>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Cargando artículos">
              {[0, 1, 2, 3, 4, 5].map((idx) => (
                <div
                  key={idx}
                  className="flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--qw2-border-light)] bg-white shadow-[0_12px_36px_rgba(0,0,0,0.04)]"
                >
                  <div className="border-b border-slate-200/75 bg-gradient-to-b from-[var(--qw2-surface-canvas)] to-[var(--qw2-surface-ice)] p-4 pb-0">
                    <div className="aspect-[16/10] w-full animate-pulse rounded-t-[8px] bg-slate-200/80" />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-[24px] sm:p-[26px]">
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        <div className="h-5 w-20 animate-pulse rounded-full bg-slate-200/80" />
                        <div className="h-5 w-24 animate-pulse rounded-full bg-slate-100" />
                      </div>
                      <div className="h-6 w-4/5 animate-pulse rounded bg-slate-200/80" />
                      <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                      <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
                    </div>
                    <div className="pt-5">
                      <div className="h-4 w-28 animate-pulse rounded bg-slate-200/70" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-[var(--qw2-border-light)] bg-white p-12 text-center">
              <p className="text-base font-bold text-[var(--qw2-text-primary)]">No encontramos artículos con ese filtro.</p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('todas')
                  setSearchQuery('')
                }}
                className="qw2-btn-secondary mt-4"
              >
                Ver todos los artículos
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((article) => (
                <Link key={article.id} to={`/blog/articulo/${article.id}`} className="group block h-full">
                  <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--qw2-border-light)] bg-white shadow-[0_12px_36px_rgba(0,0,0,0.05)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_45px_rgba(0,0,0,0.09)]">
                    <div className="border-b border-slate-200/75 bg-gradient-to-b from-[var(--qw2-surface-canvas)] to-[var(--qw2-surface-ice)] p-4 pb-0">
                      <div className="aspect-[16/10] w-full overflow-hidden rounded-t-[8px] border border-b-0 border-black/6 bg-white">
                        <img
                          src={article.image}
                          alt={article.title}
                          className="h-full w-full object-cover object-center transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                          loading="lazy"
                        />
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-[24px] sm:p-[26px]">
                      <div>
                        <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[var(--qw2-text-muted)]">
                          <span className="rounded-full bg-[var(--qw2-text-primary)]/[0.07] px-3 py-1 font-bold uppercase tracking-widest text-[var(--qw2-text-primary)]">
                            {article.categoryLabel || 'Guía'}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar size={12} />
                            <span>{article.date}</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock size={12} />
                            <span>{article.readTime}</span>
                          </span>
                        </div>
                        <WebCardTitle as="h3" className="mb-2.5 text-[var(--qw2-text-primary)]">
                          {article.title}
                        </WebCardTitle>
                        <p className="line-clamp-3 text-[15px] leading-[1.55] text-[var(--qw2-text-muted)]">
                          {article.excerpt}
                        </p>
                      </div>
                      <div className="pt-4">
                        <span className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--qw2-primary)] transition-colors group-hover:text-[var(--qw2-primary-hover)]">
                          <span>Leer artículo</span>
                          <ArrowRight size={16} className="transition-transform duration-300 ease-out group-hover:translate-x-1" />
                        </span>
                      </div>
                    </div>
                  </article>
                </Link>
              ))}
            </div>
          )}

          <div className="mt-12 text-center">
            <Link to={V2_ROUTES.hub} className="qw2-btn-primary">
              <span>Explorar herramientas de Qaway Hub</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </WebV2Layout>
  )
}
