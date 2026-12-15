import WorkspaceShell from '@/shared/shell/WorkspaceShell'
import ModuleHeader from '@/shared/shell/ModuleHeader'
import ModuleFooter from '@/shared/shell/ModuleFooter'
import { useState } from 'react'
import { Plus, Tag, Loader2, Search } from 'lucide-react'
import { usePriceLists } from '@/hooks/usePriceLists'
import PriceListCard from '@/components/pricing/PriceListCard'
import PriceListForm from '@/components/pricing/PriceListForm'
import type { PriceList } from '@/types'

export default function PriceListsPage() {
  const { lists, loading, error, createList, updateList, deleteList, toggleActive } = usePriceLists()
  const [showForm, setShowForm] = useState(false)
  const [editingList, setEditingList] = useState<PriceList | null>(null)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')

  const handleCreate = () => {
    setEditingList(null)
    setShowForm(true)
  }

  const handleEdit = (list: PriceList) => {
    setEditingList(list)
    setShowForm(true)
  }

  const handleSave = async (data: Partial<PriceList>) => {
    setSaving(true)
    try {
      if (editingList) {
        await updateList(editingList.id, data)
      } else {
        await createList(data)
      }
      setShowForm(false)
      setEditingList(null)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (confirm('¿Eliminar esta lista de precios?')) {
      await deleteList(id)
    }
  }

  const filteredLists = lists.filter(l => 
    l.name.toLowerCase().includes(search.toLowerCase()) || 
    (l.description && l.description.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <WorkspaceShell capsule footer={<ModuleFooter visibleStart={filteredLists.length > 0 ? 1 : 0} visibleEnd={filteredLists.length} total={filteredLists.length} label="listas de precios" />}>
      <ModuleHeader
        title="Listas de precios"
        description={`${lists.length} lista${lists.length !== 1 ? 's' : ''} configurada${lists.length !== 1 ? 's' : ''} para tus tarifas comerciales.`}
        icon={<Tag size={20} strokeWidth={1.8} />}
        actions={
          <>
            <button
                  onClick={handleCreate}
                  className="btn primary"
                  title="Crear nueva lista de precios"
                >
                  <Plus size={15} /> Nueva lista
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
                  placeholder="Buscar listas de precios..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            {/* Error state */}
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 mb-6">
                No se pudo guardar o cargar la lista: {error}
              </div>
            )}

            {/* Loading */}
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 size={28} className="text-[#0066ff] animate-spin" />
              </div>
            ) : filteredLists.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#e4e4e7] p-12 text-center shadow-xs">
                <div className="w-12 h-12 rounded-xl bg-[#f4f4f5] text-[#52525b] grid place-items-center mx-auto mb-3 text-xl">
                  <Tag size={24} />
                </div>
                <h3 className="text-lg font-bold text-[#111b2d] mb-1">
                  {search ? 'Sin coincidencias' : 'Sin listas de precios'}
                </h3>
                <p className="text-sm text-[#71809e] mb-6 max-w-md mx-auto">
                  {search 
                    ? 'No se encontraron listas que coincidan con tu búsqueda.' 
                    : 'Crea listas de precios para gestionar diferentes tarifas: normal, mayorista, oferta, liquidación, etc.'}
                </p>
                {!search && (
                  <button
                    onClick={handleCreate}
                    className="pxp-btn primary"
                  >
                    <Plus size={15} /> Crear primera lista
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredLists.map((list) => (
                  <PriceListCard
                    key={list.id}
                    list={list}
                    onToggleActive={toggleActive}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            )}

            {/* Form modal */}
            {showForm && (
              <PriceListForm
                list={editingList}
                onSave={handleSave}
                onClose={() => {
                  setShowForm(false)
                  setEditingList(null)
                }}
                saving={saving}
              />
            )}
          
    </WorkspaceShell>
  )
}
