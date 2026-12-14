import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '@/config/supabase'
import {
  Newspaper,
  TrendingUp,
  BookOpen,
  Target,
  Cpu,
  ArrowRight,
  Calendar,
  Clock,
  ArrowLeft,
  Search,
  Sparkles,
  Zap,
  Bot,
  Compass,
  Layers,
  Star,
  ChevronDown,
  ChevronRight,
  Headphones,
  Volume2,
} from 'lucide-react'

const categories = [
  {
    icon: Sparkles,
    title: 'I. Artificial',
    key: 'inteligencia-artificial',
    path: '/blog/inteligencia-artificial',
    description: 'Ideas, herramientas y criterio aplicado para entender la IA más allá del ruido.',
  },
  {
    icon: BookOpen,
    title: 'Productividad',
    key: 'productividad',
    path: '/blog/productividad',
    description: 'Sistemas, hábitos y recursos para trabajar con más claridad y menos fricción.',
  },
  {
    icon: TrendingUp,
    title: 'Marketing',
    key: 'marketing',
    path: '/blog/marketing',
    description: 'Captación, contenidos, CRM y decisiones comerciales conectadas a negocio real.',
  },
  {
    icon: Target,
    title: 'Diseño',
    key: 'diseno-branding',
    path: '/blog/diseno-branding',
    description: 'Comunicación visual, identidad y percepción de marca con criterio digital.',
  },
  {
    icon: Cpu,
    title: 'Automatización',
    key: 'automatizacion',
    path: '/blog/automatizacion',
    description: 'Workflows, integraciones y operaciones digitales que ahorran tiempo y errores.',
  },
]

// Los datos viven en ./data/articles.js para que el indice azul no arrastre
// este componente heredado.
import { visibleArticles } from './data/articles'


const displayFont = {
  fontFamily: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  letterSpacing: '-0.03em',
  fontWeight: 760,
}

export default function BlogPage() {
  const { category } = useParams()
  const [activeCategory, setActiveCategory] = useState(category || null)
  const [searchQuery, setSearchQuery] = useState('')
  // Caché instantáneo (SWR) para mostrar artículos en 0ms al abrir la página
  const [articlesList, setArticlesList] = useState(() => {
    try {
      const cached = localStorage.getItem('qaway_blog_articles_cache')
      if (cached) {
        const parsed = JSON.parse(cached)
        if (Array.isArray(parsed) && parsed.length > 0) return parsed
      }
    } catch (e) {}
    return []
  })

  const [loading, setLoading] = useState(() => {
    try {
      const cached = localStorage.getItem('qaway_blog_articles_cache')
      if (cached) {
        const parsed = JSON.parse(cached)
        if (Array.isArray(parsed) && parsed.length > 0) return false
      }
    } catch (e) {}
    return true
  })

  useEffect(() => {
    setActiveCategory(category || null)
  }, [category])

  // Cargar artículos dinámicamente desde Supabase (sincronizado con Blog Studio)
  useEffect(() => {
    async function fetchSupabaseArticles() {
      try {
        // Intentar consultar la tabla posts (del editor)
        let { data, error } = await supabase
          .from('web_blog_articulos')
          .select('*')
          .eq('status', 'publicado')
          .order('published_at', { ascending: false })

        // Si no encuentra la tabla posts o viene vacía, consultar blog_articles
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

        if (!error && data && data.length > 0) {
          const mappedArticles = data.map((item) => ({
            id: item.slug || item.id,
            category: item.category ? item.category.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-') : 'marketing',
            categoryLabel: item.category || item.category_label || 'General',
            formatLabel: item.format_label || 'Guía',
            title: item.title,
            excerpt: item.excerpt || '',
            content: item.content_html || item.content || item.body || '',
            date: item.published_at ? new Date(item.published_at).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }) : item.date || 'Reciente',
            readTime: item.reading_time ? `${item.reading_time} min` : item.read_time || '4 min',
            publishedAt: item.published_at || item.created_at,
            public: item.status === 'publicado' || item.public !== false,
            featured: item.featured ? { order: item.featured_order || 1, label: item.featured_label || 'Destacado' } : null,
            image: item.cover_url || item.image || item.cover_image || 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=800',
            audioUrl: item.audio_url || null,
          }))
          setArticlesList(mappedArticles)
          // Guardar en caché para la próxima visita inmediata (0ms)
          try {
            localStorage.setItem('qaway_blog_articles_cache', JSON.stringify(mappedArticles))
          } catch (e) {}
        } else {
          // Fallback a artículos locales solo si no hay ninguno en Supabase
          setArticlesList(visibleArticles)
        }
      } catch (err) {
        console.warn('[Blog] Fallback a artículos locales:', err)
        setArticlesList((prev) => (prev.length > 0 ? prev : visibleArticles))
      } finally {
        setLoading(false)
      }
    }

    fetchSupabaseArticles()
  }, [])

  const normalizedSearch = searchQuery.trim().toLowerCase()
  const isSearchActive = normalizedSearch.length > 0

  const filteredArticles = articlesList.filter((article) => {
    const matchesCategory = activeCategory ? article.category === activeCategory : true
    const searchableText = [
      article.title,
      article.excerpt,
      article.categoryLabel,
      article.formatLabel,
      (article.content || '').replace(/<[^>]+>/g, ' '),
    ]
      .join(' ')
      .toLowerCase()

    const matchesSearch = isSearchActive ? searchableText.includes(normalizedSearch) : true
    return matchesCategory && matchesSearch
  })

  // Extraer dinámicamente las categorías reales de los artículos de Supabase
  const activeCategoriesWithArticles = (() => {
    const map = new Map()
    articlesList.forEach((article) => {
      const key = article.category || 'general'
      const title = article.categoryLabel || article.category || 'General'
      if (!map.has(key)) {
        map.set(key, { key, title, countNum: 1 })
      } else {
        map.get(key).countNum += 1
      }
    })
    return Array.from(map.values())
  })()

  const selectCategory = (nextCategory) => {
    setActiveCategory(nextCategory)
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', nextCategory ? '/blog/' + nextCategory : '/blog')
    }
  }

  // 1. Artículos con marca explícita de destacados
  const explicitlyFeatured = articlesList
    .filter((article) => article.featured)
    .sort((a, b) => (a.featured?.order || 1) - (b.featured?.order || 1))

  let highlightedArticles = []
  let secondaryArticles = []

  if (explicitlyFeatured.length > 0) {
    highlightedArticles = explicitlyFeatured
    secondaryArticles = articlesList
      .filter((article) => !article.featured)
      .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
  } else if (articlesList.length <= 3) {
    // Si hay 3 o menos publicaciones en total, todas van a Destacados (portada principal llena)
    highlightedArticles = [...articlesList].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
    secondaryArticles = []
  } else {
    // Si hay más de 3 y ninguna marcada: las primeras 3 más recientes son Destacadas, el resto va a Últimos artículos
    const sorted = [...articlesList].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
    highlightedArticles = sorted.slice(0, 3)
    secondaryArticles = sorted.slice(3)
  }

  const renderArticleCard = (article, idx) => (
    <Link to={`/blog/articulo/${article.id}`} key={article.id} className="block">
      <motion.article
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.5, delay: idx * 0.08 }}
        className="group flex h-full flex-col justify-between overflow-hidden rounded-[14px] border border-black/10 bg-white shadow-[0_4px_20px_rgba(0,0,0,0.02)] transition-all duration-400 hover:border-black/25 hover:shadow-[0_20px_50px_rgba(0,0,0,0.07)]"
      >
        <div>
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-zinc-950">
            <img
              src={article.image}
              alt={article.title}
              className="h-full w-full object-cover opacity-90 transition-opacity duration-300 group-hover:opacity-100"
              loading="lazy"
            />
          </div>
          <div className="flex flex-1 flex-col justify-between p-6">
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-500">
                <span className="font-bold uppercase tracking-wider text-[#ff4b0b]">
                  {article.categoryLabel}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[#ea580c]" /> {article.date}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#ea580c]" /> {article.readTime}
                </span>
              </div>
              <h3
                className="mb-2.5 text-[20px] font-bold leading-snug text-[#191918] transition-colors duration-300 group-hover:text-zinc-600 sm:text-[22px]"
                style={displayFont}
              >
                {article.title}
              </h3>
              <p className="line-clamp-3 text-sm font-normal leading-relaxed text-black/70">
                {article.excerpt}
              </p>
            </div>
            <div className="mt-5 flex items-center justify-between text-sm font-bold text-[#191918] transition-colors duration-300 group-hover:text-[#ff4b0b]">
              <span>Leer artículo completo</span>
              <ArrowRight className="h-4 w-4 transition-all duration-300 ease-out group-hover:translate-x-2 group-hover:text-[#ff4b0b]" />
            </div>
          </div>
        </div>
      </motion.article>
    </Link>
  )

  return (
    <div className="flex min-h-screen flex-col justify-between bg-white selection:bg-[#ff4b0b] selection:text-white">
      <div>
        {/* ========================================================================= */}
        {/* HERO WORDPRESS STYLE: DEGRADADO SUAVE (BLANCO EN EL NAVBAR -> CÁLIDO)     */}
        {/* ========================================================================= */}
        {/* ========================================================================= */}
        {/* HERO WORDPRESS STYLE: DEGRADADO SUAVE CON CONTROLES INTEGRADOS            */}
        {/* ========================================================================= */}
        <section className="relative z-20 overflow-hidden border-b border-black/5 bg-gradient-to-b from-white via-[#ffe6d8] to-[#ffd0b5] pb-8 pt-20 sm:pb-10 sm:pt-28">
          <div className="mx-auto max-w-[1240px] px-6 sm:px-9">
            
            {/* Cabecera del Hero */}
            <div className="max-w-3xl">
              <div className="mb-3 inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-widest text-[#ff4b0b]">
                <span>/ Blog</span>
              </div>

              <motion.h1
                className="text-4xl font-bold tracking-tight text-[#191918] sm:text-5xl lg:text-6xl"
                style={displayFont}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                Blog<span className="text-[#ff4b0b]">.</span>
              </motion.h1>

              <motion.p
                className="mt-4 max-w-2xl text-base leading-relaxed text-black/70 sm:text-lg"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                Encuentra artículos, tutoriales y guías sobre IA, automatización, marketing, diseño y sistemas digitales.
              </motion.p>
            </div>

            {/* Fila Integrada de Control (Filtros a la izquierda + Buscador a la derecha) */}
            <motion.div
              className="mt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              {/* 1. Lista de píldoras horizontal (Izquierda) */}
              <div className="flex flex-wrap items-center gap-2.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                {/* Botón Todos */}
                <button
                  type="button"
                  onClick={() => selectCategory(null)}
                  className={`shrink-0 rounded-lg px-4 py-2.5 text-[13px] sm:text-sm font-semibold transition-all shadow-xs ${
                    activeCategory === null
                      ? 'bg-gradient-to-r from-[#ff703d] via-[#ff5a22] to-[#ff4b0b] text-white shadow-sm shadow-[#ff4b0b]/25'
                      : 'border border-black/10 bg-white/85 backdrop-blur-xs text-[#191918] hover:border-[#ff4b0b]/40 hover:text-[#ff4b0b]'
                  }`}
                >
                  Todos
                </button>

                {/* Categorías (SOLO LAS QUE TIENEN ARTÍCULOS) */}
                {activeCategoriesWithArticles.map((cat) => {
                  const isActive = activeCategory === cat.key
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => selectCategory(cat.key)}
                      className={`shrink-0 rounded-lg px-4 py-2.5 text-[13px] sm:text-sm font-semibold transition-all shadow-xs ${
                        isActive
                          ? 'bg-gradient-to-r from-[#ff703d] via-[#ff5a22] to-[#ff4b0b] text-white shadow-sm shadow-[#ff4b0b]/25'
                          : 'border border-black/10 bg-white/85 backdrop-blur-xs text-[#191918] hover:border-[#ff4b0b]/40 hover:text-[#ff4b0b]'
                      }`}
                    >
                      {cat.title}
                    </button>
                  )
                })}
              </div>

              {/* 2. Buscador Compacto en la misma fila (Derecha) */}
              <div className="w-full sm:w-80 md:w-96 shrink-0">
                <div className="flex items-center gap-3 rounded-lg border border-black/10 bg-white/90 px-3.5 py-2.5 shadow-xs backdrop-blur-xs transition-all focus-within:border-[#ff4b0b] focus-within:bg-white focus-within:shadow-[0_6px_24px_rgba(255,75,11,0.14)]">
                  <Search className="h-4 w-4 text-black/40 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar temas o herramientas..."
                    className="w-full bg-transparent text-xs sm:text-sm text-[#191918] outline-none placeholder:text-black/40"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="text-xs font-bold text-black/40 hover:text-[#ff4b0b]"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            </motion.div>

          </div>
        </section>

        <section className="bg-white pb-16 pt-8 sm:pt-10 lg:pb-24">
          <div className="mx-auto max-w-[1240px] px-6 sm:px-9">
            {loading && articlesList.length === 0 ? (
              /* Skeleton Loader suave mientras conecta por primera vez con Supabase */
              <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="animate-pulse rounded-2xl border border-black/5 bg-[#fafafc] p-4">
                    <div className="aspect-[16/9] w-full rounded-xl bg-black/5 mb-4" />
                    <div className="h-4 w-1/4 rounded bg-black/5 mb-3" />
                    <div className="h-6 w-3/4 rounded bg-black/5 mb-2" />
                    <div className="h-4 w-full rounded bg-black/5 mb-4" />
                    <div className="h-3 w-1/3 rounded bg-black/5" />
                  </div>
                ))}
              </div>
            ) : activeCategory || isSearchActive ? (
              <>
                {filteredArticles.length > 0 ? (
                  <>
                    <div className="mb-6 flex items-center justify-between gap-4 border-b border-black/10 pb-3">
                      <p className="text-xs font-bold uppercase tracking-widest text-[#191918]/60">
                        {filteredArticles.length} publicación{filteredArticles.length !== 1 ? 'es' : ''} encontrada{filteredArticles.length !== 1 ? 's' : ''}
                      </p>
                      <button
                        type="button"
                        onClick={() => { selectCategory(null); setSearchQuery('') }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#191918] transition-colors hover:text-[#ff4b0b]"
                      >
                        <ArrowLeft size={13} /> Ver todo el blog
                      </button>
                    </div>
                    <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                      {filteredArticles.map((article, idx) => renderArticleCard(article, idx))}
                    </div>
                  </>
                ) : (
                  <div className="rounded-xl border border-black/10 bg-white py-20 text-center">
                    <Newspaper className="mx-auto mb-4 h-12 w-12 text-[#191918]/30" />
                    <p className="text-sm font-bold uppercase tracking-wider text-[#191918]/60">
                      No encontramos publicaciones con ese criterio.
                    </p>
                  </div>
                )}
              </>
            ) : (
              <>
                {/* 1. SECCIÓN DESTACADOS (Sin raya divisoria sobrante) */}
                {highlightedArticles.length > 0 && (
                  <div>
                    <div className="mb-8">
                      <h2 className="text-2xl font-bold tracking-tight text-[#191918] sm:text-3xl" style={displayFont}>
                        Destacados
                      </h2>
                      <p className="mt-1 text-xs text-black/60 sm:text-sm">
                        Guías y temas seleccionados por el equipo de Qaway Lab.
                      </p>
                    </div>

                    <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                      {highlightedArticles.map((article, idx) => renderArticleCard(article, idx))}
                    </div>
                  </div>
                )}

                {/* 2. SECCIÓN ÚLTIMOS ARTÍCULOS */}
                {secondaryArticles.length > 0 && (
                  <div className="mt-16">
                    <div className="mb-8 border-b border-black/10 pb-4">
                      <h2 className="text-2xl font-bold tracking-tight text-[#191918] sm:text-3xl" style={displayFont}>
                        Últimos artículos
                      </h2>
                      <p className="mt-1 text-xs text-black/60 sm:text-sm">
                        Todas las publicaciones y novedades recientes.
                      </p>
                    </div>

                    <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                      {secondaryArticles.map((article, idx) => renderArticleCard(article, idx))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
