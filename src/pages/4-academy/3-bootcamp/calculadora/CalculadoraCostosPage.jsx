import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Calculator,
  DollarSign,
  Package,
  Clock,
  TrendingUp,
  BarChart3,
  ArrowRight,
  RotateCcw,
  Share2,
  MessageCircle,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react'

const WHATSAPP_LINK = 'https://wa.me/51999999999?text=Hola%2C%20necesito%20ayuda%20con%20mi%20costeo'

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
}

const formatCurrency = (value) => {
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
    minimumFractionDigits: 2,
  }).format(value)
}

const NumberInput = ({ label, value, onChange, prefix, placeholder, icon: Icon }) => (
  <div className="space-y-2">
    <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
      {Icon && <Icon size={16} className="text-qaway-accent" />}
      {label}
    </label>
    <div className="relative">
      {prefix && (
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-qaway-muted font-medium">
          {prefix}
        </span>
      )}
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        placeholder={placeholder}
        className={`w-full bg-qaway-dark-3 border border-qaway-dark-4 rounded-xl text-white text-lg font-medium
          ${prefix ? 'pl-12' : 'pl-4'} pr-4 py-3.5
          focus:outline-none focus:ring-2 focus:ring-qaway-accent/50 focus:border-qaway-accent
          transition-all duration-200 placeholder:text-qaway-muted`}
      />
    </div>
  </div>
)

const TextInput = ({ label, value, onChange, placeholder, icon: Icon }) => (
  <div className="space-y-2">
    <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
      {Icon && <Icon size={16} className="text-qaway-accent" />}
      {label}
    </label>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full bg-qaway-dark-3 border border-qaway-dark-4 rounded-xl text-white text-lg font-medium
        pl-4 pr-4 py-3.5
        focus:outline-none focus:ring-2 focus:ring-qaway-accent/50 focus:border-qaway-accent
        transition-all duration-200 placeholder:text-qaway-muted"
    />
  </div>
)

const ResultCard = ({ icon: Icon, label, value, highlight, subtitle }) => (
  <motion.div
    variants={fadeInUp}
    className={`relative overflow-hidden rounded-2xl p-6 ${
      highlight
        ? 'bg-gradient-to-br from-qaway-accent/20 to-qaway-accent-dark/10 border border-qaway-accent/30'
        : 'bg-qaway-dark-3 border border-qaway-dark-4'
    }`}
  >
    <div className="flex items-start justify-between">
      <div className="space-y-1">
        <p className="text-sm text-qaway-muted font-medium">{label}</p>
        <p className={`text-3xl font-bold font-display ${highlight ? 'text-qaway-accent' : 'text-white'}`}>
          {value}
        </p>
        {subtitle && <p className="text-xs text-qaway-muted-light">{subtitle}</p>}
      </div>
      <div className={`p-3 rounded-xl ${highlight ? 'bg-qaway-accent/20' : 'bg-qaway-dark-4'}`}>
        <Icon size={24} className={highlight ? 'text-qaway-accent' : 'text-qaway-muted'} />
      </div>
    </div>
  </motion.div>
)

const BreakEvenBar = ({ value, max }) => {
  const percentage = max > 0 ? Math.min((value / max) * 100, 100) : 0
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span className="text-qaway-muted">Punto de equilibrio</span>
        <span className="text-white font-medium">{Math.ceil(value)} unidades</span>
      </div>
      <div className="h-3 bg-qaway-dark-4 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className="h-full bg-gradient-to-r from-qaway-accent to-qaway-accent-light rounded-full"
        />
      </div>
    </div>
  )
}

export default function CalculadoraCostosPage() {
  const [productName, setProductName] = useState('')
  const [materiales, setMateriales] = useState(0)
  const [horasManoObra, setHorasManoObra] = useState(0)
  const [tarifaHora, setTarifaHora] = useState(0)
  const [gastosFijos, setGastosFijos] = useState(0)
  const [unidadesMes, setUnidadesMes] = useState(0)
  const [margen, setMargen] = useState(30)
  const [showResults, setShowResults] = useState(false)

  const resultados = useMemo(() => {
    const costoManoObra = horasManoObra * tarifaHora
    const costoVariable = materiales + costoManoObra
    const costoFijoPorUnidad = unidadesMes > 0 ? gastosFijos / unidadesMes : 0
    const costoTotal = costoVariable + costoFijoPorUnidad
    const precioVenta = costoTotal * (1 + margen / 100)
    const gananciaPorUnidad = precioVenta - costoTotal
    const puntoEquilibrio = precioVenta > costoVariable
      ? gastosFijos / (precioVenta - costoVariable)
      : 0
    const ingresoMensual = precioVenta * unidadesMes
    const gananciaMensual = gananciaPorUnidad * unidadesMes

    return {
      costoManoObra,
      costoVariable,
      costoFijoPorUnidad,
      costoTotal,
      precioVenta,
      gananciaPorUnidad,
      puntoEquilibrio,
      ingresoMensual,
      gananciaMensual,
    }
  }, [materiales, horasManoObra, tarifaHora, gastosFijos, unidadesMes, margen])

  const hasData = materiales > 0 || horasManoObra > 0 || gastosFijos > 0

  const handleCalculate = () => {
    if (hasData) setShowResults(true)
  }

  const handleReset = () => {
    setProductName('')
    setMateriales(0)
    setHorasManoObra(0)
    setTarifaHora(0)
    setGastosFijos(0)
    setUnidadesMes(0)
    setMargen(30)
    setShowResults(false)
  }

  const handleShare = () => {
    const text = `Mi precio de venta sugerido es ${formatCurrency(resultados.precioVenta)} por unidad`
    if (navigator.share) {
      navigator.share({ title: 'Calculadora de Costos', text })
    } else {
      navigator.clipboard.writeText(text)
      alert('Copiado al portapapeles')
    }
  }

  return (
    <div className="min-h-screen bg-qaway-dark">
      {/* Hero */}
      <section className="relative pt-32 pb-16 px-6 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-qaway-accent/5 to-transparent" />
        <div className="relative max-w-4xl mx-auto text-center space-y-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-2 bg-qaway-accent/10 text-qaway-accent px-4 py-2 rounded-full border border-qaway-accent/20"
          >
            <Calculator size={16} />
            <span className="text-sm font-medium">Herramienta del Bootcamp</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-5xl lg:text-6xl font-bold text-white font-display"
          >
            Calculadora de{' '}
            <span className="text-qaway-accent">Costos Unitarios</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg text-qaway-muted-light max-w-2xl mx-auto"
          >
            Descubre cuánto te cuesta producir cada unidad y cuál debería ser tu precio de venta para generar ganancia real.
          </motion.p>
        </div>
      </section>

      {/* Calculator */}
      <section className="px-6 pb-24">
        <div className="max-w-4xl mx-auto">
          <AnimatePresence mode="wait">
            {!showResults ? (
              <motion.div
                key="form"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                {/* Product Name */}
                <div className="bg-qaway-dark-2 border border-qaway-dark-4 rounded-2xl p-6 md:p-8 space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-qaway-accent/10 rounded-lg">
                      <Package size={20} className="text-qaway-accent" />
                    </div>
                    <h2 className="text-xl font-bold text-white">¿Qué estás costeando?</h2>
                  </div>
                  <TextInput
                    label="Nombre del producto o servicio"
                    value={productName}
                    onChange={setProductName}
                    placeholder="Ej: Camisetas personalizadas, Consultoría digital..."
                    icon={Sparkles}
                  />
                </div>

                {/* Costs */}
                <div className="bg-qaway-dark-2 border border-qaway-dark-4 rounded-2xl p-6 md:p-8 space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-qaway-accent/10 rounded-lg">
                      <DollarSign size={20} className="text-qaway-accent" />
                    </div>
                    <h2 className="text-xl font-bold text-white">Costos por unidad</h2>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <NumberInput
                      label="Materiales por unidad"
                      value={materiales}
                      onChange={setMateriales}
                      prefix="S/"
                      placeholder="0.00"
                      icon={Package}
                    />
                    <div className="space-y-4">
                      <NumberInput
                        label="Horas de mano de obra"
                        value={horasManoObra}
                        onChange={setHorasManoObra}
                        placeholder="0"
                        icon={Clock}
                      />
                      <NumberInput
                        label="Tarifa por hora"
                        value={tarifaHora}
                        onChange={setTarifaHora}
                        prefix="S/"
                        placeholder="0.00"
                        icon={DollarSign}
                      />
                    </div>
                  </div>

                  {horasManoObra > 0 && tarifaHora > 0 && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="bg-qaway-dark-3 rounded-xl p-4 flex items-center gap-3"
                    >
                      <CheckCircle2 size={18} className="text-green-400" />
                      <span className="text-sm text-gray-300">
                        Costo de mano de obra:{' '}
                        <span className="text-white font-bold">
                          {formatCurrency(horasManoObra * tarifaHora)}
                        </span>
                        {' '}({horasManoObra}h x {formatCurrency(tarifaHora)}/h)
                      </span>
                    </motion.div>
                  )}
                </div>

                {/* Fixed Costs */}
                <div className="bg-qaway-dark-2 border border-qaway-dark-4 rounded-2xl p-6 md:p-8 space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-qaway-accent/10 rounded-lg">
                      <BarChart3 size={20} className="text-qaway-accent" />
                    </div>
                    <h2 className="text-xl font-bold text-white">Costos fijos y volumen</h2>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <NumberInput
                      label="Gastos fijos mensuales"
                      value={gastosFijos}
                      onChange={setGastosFijos}
                      prefix="S/"
                      placeholder="0.00"
                      icon={DollarSign}
                    />
                    <NumberInput
                      label="Unidades esperadas al mes"
                      value={unidadesMes}
                      onChange={setUnidadesMes}
                      placeholder="0"
                      icon={Package}
                    />
                  </div>

                  {gastosFijos > 0 && unidadesMes > 0 && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="bg-qaway-dark-3 rounded-xl p-4 flex items-center gap-3"
                    >
                      <CheckCircle2 size={18} className="text-green-400" />
                      <span className="text-sm text-gray-300">
                        Costo fijo por unidad:{' '}
                        <span className="text-white font-bold">
                          {formatCurrency(gastosFijos / unidadesMes)}
                        </span>
                      </span>
                    </motion.div>
                  )}
                </div>

                {/* Margin */}
                <div className="bg-qaway-dark-2 border border-qaway-dark-4 rounded-2xl p-6 md:p-8 space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-qaway-accent/10 rounded-lg">
                      <TrendingUp size={20} className="text-qaway-accent" />
                    </div>
                    <h2 className="text-xl font-bold text-white">Margen de ganancia</h2>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-qaway-muted-light">{margen}%</span>
                      <span className="text-white font-bold text-lg">
                        {margen >= 50 ? '🔥 Alto' : margen >= 30 ? '✅ Saludable' : '⚠️ Bajo'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="200"
                      value={margen}
                      onChange={(e) => setMargen(parseInt(e.target.value))}
                      className="w-full h-2 bg-qaway-dark-4 rounded-full appearance-none cursor-pointer
                        [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6
                        [&::-webkit-slider-thumb]:bg-qaway-accent [&::-webkit-slider-thumb]:rounded-full
                        [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-glow-accent-sm"
                    />
                    <div className="flex justify-between text-xs text-qaway-muted">
                      <span>5%</span>
                      <span>50%</span>
                      <span>100%</span>
                      <span>200%</span>
                    </div>
                  </div>
                </div>

                {/* Calculate Button */}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleCalculate}
                  disabled={!hasData}
                  className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-3 transition-all duration-200 ${
                    hasData
                      ? 'bg-qaway-accent text-white hover:bg-qaway-accent-dark shadow-glow-accent'
                      : 'bg-qaway-dark-4 text-qaway-muted cursor-not-allowed'
                  }`}
                >
                  Calcular precio de venta
                  <ArrowRight size={20} />
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key="results"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                {/* Product Header */}
                {productName && (
                  <div className="text-center space-y-2">
                    <p className="text-qaway-muted text-sm">Calculando para</p>
                    <h2 className="text-2xl font-bold text-white font-display">{productName}</h2>
                  </div>
                )}

                {/* Main Result */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.2 }}
                  className="bg-gradient-to-br from-qaway-accent/20 to-qaway-accent-dark/10 border border-qaway-accent/30 rounded-2xl p-8 text-center space-y-4"
                >
                  <p className="text-qaway-muted-light text-lg">Precio de venta sugerido</p>
                  <p className="text-5xl md:text-6xl font-bold text-qaway-accent font-display">
                    {formatCurrency(resultados.precioVenta)}
                  </p>
                  <p className="text-qaway-muted text-sm">por unidad</p>
                </motion.div>

                {/* Results Grid */}
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <ResultCard
                    icon={DollarSign}
                    label="Costo variable"
                    value={formatCurrency(resultados.costoVariable)}
                    subtitle="Materiales + mano de obra"
                  />
                  <ResultCard
                    icon={BarChart3}
                    label="Costo fijo/unidad"
                    value={formatCurrency(resultados.costoFijoPorUnidad)}
                    subtitle="Gastos fijos / unidades"
                  />
                  <ResultCard
                    icon={Package}
                    label="Costo total/unidad"
                    value={formatCurrency(resultados.costoTotal)}
                    subtitle="Variable + fijo"
                  />
                  <ResultCard
                    icon={TrendingUp}
                    label="Ganancia/unidad"
                    value={formatCurrency(resultados.gananciaPorUnidad)}
                    highlight
                    subtitle={`${margen}% de margen`}
                  />
                  <ResultCard
                    icon={BarChart3}
                    label="Ingreso mensual"
                    value={formatCurrency(resultados.ingresoMensual)}
                    subtitle={`${unidadesMes} unidades/mes`}
                  />
                  <ResultCard
                    icon={TrendingUp}
                    label="Ganancia mensual"
                    value={formatCurrency(resultados.gananciaMensual)}
                    highlight
                    subtitle="Beneficio neto"
                  />
                </div>

                {/* Break Even */}
                <div className="bg-qaway-dark-2 border border-qaway-dark-4 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <AlertTriangle size={20} className="text-yellow-400" />
                    <h3 className="text-lg font-bold text-white">Punto de equilibrio</h3>
                  </div>
                  <BreakEvenBar value={resultados.puntoEquilibrio} max={unidadesMes || 100} />
                  <p className="text-sm text-qaway-muted-light">
                    Necesitas vender <span className="text-white font-bold">{Math.ceil(resultados.puntoEquilibrio)} unidades</span> al mes para cubrir todos tus gastos.
                  </p>
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-4">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleShare}
                    className="flex-1 py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 bg-qaway-dark-3 border border-qaway-dark-4 text-white hover:border-qaway-accent/50 transition-all"
                  >
                    <Share2 size={18} />
                    Compartir resultado
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleReset}
                    className="flex-1 py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 bg-qaway-dark-3 border border-qaway-dark-4 text-white hover:border-qaway-accent/50 transition-all"
                  >
                    <RotateCcw size={18} />
                    Calcular otro producto
                  </motion.button>
                </div>

                {/* WhatsApp CTA */}
                <motion.a
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  href={WHATSAPP_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-3 bg-green-600 text-white hover:bg-green-700 transition-all shadow-lg"
                >
                  <MessageCircle size={20} />
                  ¿Necesitas ayuda con tu costeo? Escríbeme
                </motion.a>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </div>
  )
}
