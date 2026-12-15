import WorkspaceShell from '@/shared/shell/WorkspaceShell'
import ModuleHeader from '@/shared/shell/ModuleHeader'
import { useState } from 'react'
import { FileText, Plus, Search, Loader2, AlertCircle, X } from 'lucide-react'
import { useCatalogs } from '@/hooks/useCatalogs'
import { CatalogCard } from '@/components/catalog/CatalogCard'
import type { Catalog } from '@/types'

export default function CatalogsPage() {
  const { catalogs, loading, error, pagination, setPage, deleteCatalog, createCatalog } = useCatalogs()
  const [searchTerm, setSearchTerm] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ name: '', description: '', is_public: false })

  const filteredCatalogs = catalogs.filter(catalog =>
    catalog.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (catalog.description && catalog.description.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  const handleDelete = async (catalog: Catalog) => {
    if (window.confirm(`¿Eliminar el catálogo "${catalog.name}"?`)) {
      await deleteCatalog(catalog.id)
    }
  }

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!form.name.trim()) return
    try {
      setSaving(true)
      await createCatalog({
        name: form.name.trim(),
        description: form.description.trim() || null,
        is_public: form.is_public,
        template: 'professional',
        campaign_id: null,
        pdf_url: null,
        public_url: null,
      })
      setForm({ name: '', description: '', is_public: false })
      setShowForm(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <WorkspaceShell capsule={false}>
      <ModuleHeader
        title="Catálogos Digitales"
        description="Genera catálogos PDF y vistas públicas de tus productos para clientes."
        icon={<FileText size={20} strokeWidth={1.8} />}
        actions={
          <>
            <button
                  onClick={() => setShowForm(true)}
                  className="btn primary"
                  title="Crear nuevo catálogo"
                >
                  <Plus size={15} /> Nuevo catálogo
                </button>
          </>
        }
      />

            {/* Toolbar oficial */}
            <div className="pxp-toolbar">
              <div className="pxp-search">
                <Search size={15} style={{ color: 'var(--muted)' }} />
                <input
                  type="text"
                  placeholder="Buscar catálogos..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {/* Content + pie de paginación siempre visible (patrón shared) */}
            <section className="pxp-table-wrap">
              {loading ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 size={28} className="text-[#0066ff] animate-spin" />
                </div>
              ) : error ? (
                <div className="flex items-center gap-3 p-4 m-4 bg-red-50 border border-red-200 rounded-xl">
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                  <span className="text-sm text-red-700">{error}</span>
                </div>
              ) : filteredCatalogs.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="w-12 h-12 rounded-xl bg-[#f4f4f5] text-[#52525b] grid place-items-center mx-auto mb-3 text-xl">
                    <FileText size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-[#111b2d] mb-1">
                    {searchTerm ? 'Sin coincidencias' : 'No hay catálogos creados'}
                  </h3>
                  <p className="text-sm text-[#71809e] mb-6 max-w-md mx-auto">
                    {searchTerm
                      ? 'No se encontraron catálogos que coincidan con tu búsqueda.'
                      : 'Crea tu primer catálogo para generar enlaces públicos o PDFs descargables.'}
                  </p>
                  {!searchTerm && (
                    <button
                      onClick={() => setShowForm(true)}
                      className="pxp-btn primary"
                    >
                      <Plus size={15} /> Crear catálogo
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
                  {filteredCatalogs.map(catalog => (
                    <CatalogCard
                      key={catalog.id}
                      catalog={catalog}
                      onEdit={(c) => console.log('Edit:', c)}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>
              )}

              <div className="pxp-table-footer">
                <span>
                  Mostrando {filteredCatalogs.length ? (pagination.page - 1) * pagination.per_page + 1 : 0} a{' '}
                  {Math.min(pagination.page * pagination.per_page, filteredCatalogs.length)} de{' '}
                  {pagination.total} catálogos
                </span>
                <div className="pxp-footer-spacer" />
                <span>Filas por página</span>
                <select
                  className="pxp-select"
                  style={{ height: 34, minWidth: 68 }}
                  value={pagination.per_page}
                  disabled
                >
                  <option value={pagination.per_page}>{pagination.per_page}</option>
                </select>
                <div className="pxp-pagination">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage(Math.max(1, pagination.page - 1))}
                  >
                    ‹
                  </button>
                  {Array.from({ length: Math.min(Math.max(1, pagination.total_pages), 5) }, (_, i) => i + 1).map(n => (
                    <button
                      key={n}
                      type="button"
                      className={pagination.page === n ? 'active' : ''}
                      onClick={() => setPage(n)}
                    >
                      {n}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={pagination.page >= Math.max(1, pagination.total_pages)}
                    onClick={() => setPage(Math.min(Math.max(1, pagination.total_pages), pagination.page + 1))}
                  >
                    ›
                  </button>
                </div>
              </div>
            </section>

            {/* Modal Form */}
            {showForm && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                onClick={() => setShowForm(false)}
              >
                <form
                  onSubmit={handleCreate}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl border border-[#e4e4e7]"
                >
                  <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-3">
                    <h2 className="text-lg font-bold text-[#111b2d]">Nuevo catálogo</h2>
                    <button
                      type="button"
                      onClick={() => setShowForm(false)}
                      className="text-[#71809e] hover:text-[#111b2d] font-bold text-lg cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#52525b] mb-1.5">Nombre del catálogo</label>
                    <input
                      required
                      placeholder="Ej. Colección Verano 2026"
                      value={form.name}
                      onChange={e => setForm({ ...form, name: e.target.value })}
                      className="w-full rounded-xl border border-[#e2e8f0] px-3.5 py-2.5 text-sm outline-none focus:border-[#0066ff]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#52525b] mb-1.5">Descripción (opcional)</label>
                    <textarea
                      placeholder="Detalles del catálogo o tarifas..."
                      value={form.description}
                      onChange={e => setForm({ ...form, description: e.target.value })}
                      className="w-full rounded-xl border border-[#e2e8f0] px-3.5 py-2.5 text-sm outline-none focus:border-[#0066ff] min-h-[80px]"
                    />
                  </div>
                  <label className="flex items-center gap-2.5 text-sm text-[#34415b] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.is_public}
                      onChange={e => setForm({ ...form, is_public: e.target.checked })}
                      className="w-4 h-4 rounded text-[#0066ff] focus:ring-[#0066ff]"
                    />
                    <span>Publicar catálogo (acceso público para clientes)</span>
                  </label>
                  <button
                    disabled={saving}
                    className="w-full pxp-btn primary justify-center"
                    style={{ height: '42px', marginTop: '14px' }}
                  >
                    {saving ? 'Guardando catálogo...' : 'Guardar catálogo'}
                  </button>
                </form>
              </div>
            )}
          
    </WorkspaceShell>
  )
}
