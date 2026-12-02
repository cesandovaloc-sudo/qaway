import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Calculator,
  FileText,
  BookOpen,
  Link2,
  CheckSquare,
  Rocket,
  LayoutDashboard,
} from 'lucide-react'

const tools = [
  { slug: 'landing', label: 'Landing de Venta', icon: Rocket, color: 'from-purple-500 to-pink-500' },
  { slug: 'calculadora', label: 'Calculadora de Costos', icon: Calculator, color: 'from-orange-500 to-red-500' },
  { slug: 'ficha-negocio', label: 'Ficha de Negocio', icon: FileText, color: 'from-blue-500 to-cyan-500' },
  { slug: 'prompts', label: 'Biblioteca de Prompts', icon: BookOpen, color: 'from-green-500 to-emerald-500' },
  { slug: 'links', label: 'Links Verificados', icon: Link2, color: 'from-pink-500 to-rose-500' },
  { slug: 'checklist', label: 'Checklist del Bootcamp', icon: CheckSquare, color: 'from-yellow-500 to-amber-500' },
  { slug: 'dashboard', label: 'Dashboard del Bootcamp', icon: LayoutDashboard, color: 'from-sky-500 to-indigo-500' },
]

/**
 * Índice del Bootcamp "Cero a Despliegue" en `/academy/bootcamp`.
 * Las herramientas conservan su diseño original (app standalone oscura).
 */
export default function BootcampHomePage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-qaway-dark px-6 py-20">
      <div className="w-full max-w-4xl space-y-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4 text-center"
        >
          <h1 className="font-display text-4xl font-bold text-white md:text-6xl">
            Cero a <span className="text-qaway-accent">Despliegue</span>
          </h1>
          <p className="mx-auto max-w-xl text-lg text-qaway-muted-light">
            Herramientas del bootcamp. Selecciona una para explorar.
          </p>
        </motion.div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool, i) => (
            <motion.div
              key={tool.slug}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <Link
                to={`/academy/bootcamp/${tool.slug}`}
                className="group block rounded-2xl border border-qaway-dark-4 bg-qaway-dark-2 p-6 transition-all duration-300 hover:border-qaway-accent/50"
              >
                <div
                  className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${tool.color} transition-transform group-hover:scale-110`}
                >
                  <tool.icon size={24} className="text-white" />
                </div>
                <h3 className="text-lg font-bold text-white transition-colors group-hover:text-qaway-accent">
                  {tool.label}
                </h3>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}
