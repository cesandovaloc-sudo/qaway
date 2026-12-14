import { useEffect, useState } from 'react'
import { Receipt, Plus, Trash2 } from 'lucide-react'
import { useClinica } from '../../../clinica/context/ClinicaContext'
import { clinicaService } from '../../../services/clinicaService'
import WorkspaceShell from '../../../shared/shell/WorkspaceShell'

type Consulta = { id: string; motivo?: string; fecha?: string; paciente_id?: string }
type Producto = { id: string; name: string; price: number }
type Item = { inv_product_id: string; cantidad: number }

export default function CobrosListaView() {
  const { clinic } = useClinica()
  const [consultas, setConsultas] = useState<Consulta[]>([])
  const [productos, setProductos] = useState<Producto[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [consultaId, setConsultaId] = useState('')
  const [method, setMethod] = useState('efectivo')
  const [items, setItems] = useState<Item[]>([{ inv_product_id: '', cantidad: 1 }])
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!clinic?.id) return
    setLoading(true)
    setError(null)
    Promise.all([
      clinicaService.listConsultas(clinic.id),
      clinicaService.listProductos(clinic.id),
    ])
      .then(([consRes, prodRes]) => {
        if (consRes.error) setError((consRes.error as { message?: string })?.message ?? 'Error al cargar consultas.')
        else setConsultas((consRes.data as Consulta[]) ?? [])
        if (prodRes.error) setError((prodRes.error as { message?: string })?.message ?? 'Error al cargar productos.')
        else setProductos((prodRes.data as Producto[]) ?? [])
      })
      .finally(() => setLoading(false))
  }, [clinic?.id])

  const addItem = () => setItems((prev) => [...prev, { inv_product_id: '', cantidad: 1 }])
  const removeItem = (idx: number) => setItems((prev) => prev.filter((_, i) => i !== idx))
  const updateItem = (idx: number, patch: Partial<Item>) =>
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!consultaId) return
    const validItems = items.filter((it) => it.inv_product_id && it.cantidad > 0)
    if (validItems.length === 0) {
      setError('Agrega al menos un producto.')
      return
    }
    setSubmitting(true)
    setError(null)
    setSuccess(null)
    const { data, error } = await clinicaService.cobrarConsulta(consultaId, validItems, method)
    setSubmitting(false)
    if (error) {
      setError((error as { message?: string })?.message ?? 'Error al cobrar.')
      return
    }
    setSuccess(`Venta creada: ${String(data)}`)
    setItems([{ inv_product_id: '', cantidad: 1 }])
  }

  return (
    <WorkspaceShell
      moduleSlug="cobros"
      totalCount={consultas.length}
      visibleCount={consultas.length}
    >
      {loading && (
        <p className="text-muted text-sm bg-ink-2 border border-line rounded-xl p-6 text-center">
          Cargando…
        </p>
      )}
      {error && (
        <p className="text-danger text-sm bg-ink-2 border border-line rounded-xl p-6 text-center">
          {error}
        </p>
      )}
      {!loading && (
        <form onSubmit={handleSubmit} className="bg-ink-2 border border-line rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Receipt className="w-4 h-4 text-accent" />
            <h2 className="qw-card-h2 text-slate-900">Cobrar consulta</h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-3 mb-4">
            <label className="text-sm">
              <span className="text-xs text-muted font-bold mb-1 block">Consulta</span>
              <select
                value={consultaId}
                onChange={(e) => setConsultaId(e.target.value)}
                className="w-full rounded-xl border border-line bg-ink px-3 py-2 text-slate-900"
                required
              >
                <option value="">Seleccionar…</option>
                {consultas.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.motivo ?? 'Consulta'} {c.fecha ? `· ${new Date(c.fecha).toLocaleDateString()}` : ''}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="text-xs text-muted font-bold mb-1 block">Método de pago</span>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full rounded-xl border border-line bg-ink px-3 py-2 text-slate-900"
              >
                <option value="efectivo">Efectivo</option>
                <option value="yape">Yape</option>
                <option value="tarjeta">Tarjeta</option>
                <option value="transferencia">Transferencia</option>
              </select>
            </label>
          </div>

          <div className="space-y-2 mb-4">
            <span className="text-xs text-muted font-bold block">Productos (Inventario)</span>
            {items.map((it, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <select
                  value={it.inv_product_id}
                  onChange={(e) => updateItem(idx, { inv_product_id: e.target.value })}
                  className="flex-1 rounded-xl border border-line bg-ink px-3 py-2 text-slate-900 text-sm"
                >
                  <option value="">Producto…</option>
                  {productos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (S/ {Number(p.price).toFixed(2)})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={it.cantidad}
                  onChange={(e) => updateItem(idx, { cantidad: Number(e.target.value) || 1 })}
                  className="w-20 rounded-xl border border-line bg-ink px-3 py-2 text-slate-900 text-sm"
                />
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  className="p-2 text-muted hover:text-danger"
                  aria-label="Quitar"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addItem}
              className="text-xs text-accent font-bold hover:underline inline-flex items-center gap-1"
            >
              <Plus className="w-3 h-3" /> Agregar producto
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="qw-btn inline-flex items-center gap-1.5 rounded-xl bg-accent text-white px-4 py-2 font-bold hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? 'Cobrando…' : 'Cobrar'}
            </button>
            {success && <span className="text-sm text-accent">{success}</span>}
          </div>
        </form>
      )}
      {!clinic && (
        <p className="text-muted text-sm bg-ink-2 border border-line rounded-xl p-6 text-center">
          Sin clínica activa.
        </p>
      )}
    </WorkspaceShell>
  )
}
