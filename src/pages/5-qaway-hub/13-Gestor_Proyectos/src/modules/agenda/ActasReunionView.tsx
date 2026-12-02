import React from 'react';
import { CheckCircle2, ClipboardCheck, FileText, Pencil, Plus, Users } from 'lucide-react';
import type { Item } from './AgendaView';

interface ActasReunionViewProps {
  items: Item[];
  onSelectItem: (item: Item) => void;
  onCreateActa: () => void;
  formatDatePE: (iso: string) => string;
}

export default function ActasReunionView({
  items,
  onSelectItem,
  onCreateActa,
  formatDatePE,
}: ActasReunionViewProps) {
  const porCompletar = items.filter((m) => m.status === 'Pendiente' || (m.status as string) === 'Sin información').length;
  const enProceso = items.filter((m) => m.status === 'En proceso' || m.status === 'En curso').length;
  const cumplen = items.filter((m) => m.status === 'Cumple').length;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div>
          <h2 className="text-[15.5px] font-bold text-slate-900 m-0">Actas y acuerdos</h2>
          <p className="text-[12.5px] text-slate-500 mt-0.5 mb-0">
            Prepara el acta, adjunta evidencias y da seguimiento a compromisos de reunión.
          </p>
        </div>
        <button type="button" className="btn primary" onClick={onCreateActa}>
          <Plus size={15} />
          <span>Crear acta</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
          <FileText size={18} className="text-slate-500 shrink-0" />
          <div className="flex flex-1 items-baseline justify-between">
            <span className="text-[12.5px] font-semibold text-slate-600">Por completar</span>
            <b className="text-[18px] font-bold text-slate-900 tabular-nums">{porCompletar}</b>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50/60 px-3.5 py-2.5">
          <Pencil size={18} className="text-amber-600 shrink-0" />
          <div className="flex flex-1 items-baseline justify-between">
            <span className="text-[12.5px] font-semibold text-amber-800">En proceso</span>
            <b className="text-[18px] font-bold text-slate-900 tabular-nums">{enProceso}</b>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          <div className="flex flex-1 items-baseline justify-between">
            <span className="text-[12.5px] font-semibold text-emerald-800">Cumplen</span>
            <b className="text-[18px] font-bold text-slate-900 tabular-nums">{cumplen}</b>
          </div>
        </div>
      </div>

      <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
        {items.length === 0 ? (
          <div className="p-8 text-center text-[13px] text-slate-500">
            No hay sesiones registradas para mostrar actas.
          </div>
        ) : (
          items.map((m) => {
            const badgeClass =
              m.status === 'Cumple'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : m.status === 'En proceso' || m.status === 'En curso'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200';
            return (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600">
                    <FileText size={18} />
                  </div>
                  <div className="min-w-0">
                    <b className="block truncate text-[13.5px] font-bold text-slate-900">{m.name}</b>
                    <small className="block text-[12px] text-slate-500">
                      {m.code || m.id} · {m.start ? formatDatePE(m.start) : 'Sin fecha'} · {m.unit || m.region || 'General'}
                    </small>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11.5px] text-slate-600">
                      <span className={`rounded-full border px-2 py-0.5 font-semibold ${badgeClass}`}>
                        {m.status}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users size={13} />
                        {m.gestor || 'Sin responsable'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ClipboardCheck size={13} />
                        {m.deliverables?.length || 0} acuerdos
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn secondary"
                  onClick={() => onSelectItem(m)}
                >
                  <Pencil size={14} />
                  <span>{m.status === 'Pendiente' ? 'Preparar' : 'Editar acta'}</span>
                </button>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
