// Fallback local de articulos del blog.
// Vive fuera de los componentes para que el indice azul (BlogPage.jsx) no
// arrastre el componente naranja heredado (BlogPageLegacy.jsx) ni su CSS.
import { isPublicSiteMode } from '@/config/siteVisibility'
import qawayCalendarImage from '../../6-recursos/assets/qaway-calendar.webp'

export const articles = [
  {
    id: 'google-calendar-dominado-guia-productividad',
    category: 'productividad',
    categoryLabel: 'Productividad',
    formatLabel: 'Guia',
    title: 'Google Calendar Dominado: guia para ordenar tu semana con IA',
    excerpt: 'Aprende a usar Google Calendar con metodo, bloques de tiempo, tareas y apoyo de IA para reducir friccion operativa.',
    content: "<p className='mb-4'>Google Calendar puede ser mucho mas que una agenda de reuniones. Usado con metodo, se convierte en un sistema operativo semanal para decidir prioridades, proteger bloques de trabajo profundo y coordinar tareas sin depender de la memoria.</p><h3 className='text-xl font-bold mt-6 mb-3 text-zinc-950'>La idea central</h3><p className='mb-4'>Primero separa eventos, tareas y recordatorios. Luego crea calendarios secundarios para distinguir trabajo, foco, seguimiento comercial y vida personal. Esta estructura permite que la IA sugiera horarios, detecte conflictos y ayude a planificar semanas mas realistas.</p><h3 className='text-xl font-bold mt-6 mb-3 text-zinc-950'>Como empezar</h3><p className='mb-4'>Define bloques fijos, deja espacios de recuperacion y revisa tu calendario cada viernes. Si quieres profundizar, el recurso Google Calendar Dominado incluye una guia extendida y una plantilla practica para aplicar este sistema paso a paso.</p>",
    date: '08 Jul 2026',
    readTime: '7 min',
    publishedAt: '2026-07-08',
    public: true,
    homeSection: 'featured',
    featured: {
      order: 1,
      label: 'Guia publica',
      icon: 'book'
    },
    image: qawayCalendarImage,
    relatedCta: {
      title: 'Google Calendar Dominado',
      description: 'Descarga nuestra guía extendida y plantilla práctica para aplicar este sistema de productividad paso a paso y tomar el control de tu tiempo.',
      image: qawayCalendarImage,
      link: '/recursos/ebooks/google-calendar-dominado',
      buttonText: 'Acceder al Recurso'
    }
  },
  {
    id: 'como-automatizar-facturacion-make-chatgpt',
    category: 'automatizacion',
    categoryLabel: 'Automatización',
    formatLabel: 'Tutorial',
    title: 'Cómo estructurar una facturación automática con Make y ChatGPT',
    excerpt: 'Automatiza la generación de facturas, almacenamiento de PDFs y envío por correo sin mover un solo dedo.',
    content: "<p className='mb-4'>Automatizar tareas repetitivas es uno de los mejores retornos de inversión cuando implementas Inteligencia Artificial en tu negocio. En este artículo, aprenderás a construir un flujo automatizado que toma datos de un formulario de venta, genera una factura formal usando ChatGPT, crea un PDF limpio y lo envía al correo del cliente de manera 100% autónoma.</p><h3 className='text-xl font-bold mt-6 mb-3 text-zinc-950'>El workflow en 3 pasos clave:</h3><ul className='list-disc pl-5 mb-4 space-y-2'><li><strong>Paso 1: El disparador (Trigger):</strong> Conectamos la pasarela de pagos (como Stripe o WooCommerce) a Make para detectar cada nueva compra.</li><li><strong>Paso 2: Procesamiento y estructura con ChatGPT:</strong> La IA se encarga de formatear el concepto, validar el tipo de cambio y estructurar la información fiscal sin errores.</li><li><strong>Paso 3: Generación del PDF y Envío:</strong> Usamos un generador de plantillas PDF para crear el documento final y enviarlo vía Gmail automáticamente.</li></ul><p>Este sistema reduce a cero los errores de facturación y libera más de 10 horas de trabajo operativo al mes para tu equipo.</p>",
    date: '04 Jun 2026',
    readTime: '5 min',
    publishedAt: '2026-06-04',
    homeSection: 'featured',
    featured: {
      order: 1,
      label: 'Destacado',
      icon: 'trending'
    },
    image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=800',
  },
  {
    id: 'guia-crm-notion-whatsapp',
    category: 'marketing',
    categoryLabel: 'Marketing',
    formatLabel: 'Guía',
    title: 'Guía paso a paso: CRM en Notion y envíos por WhatsApp',
    excerpt: 'Crea un embudo comercial conectado a WhatsApp para notificar a tu equipo sobre leads calificados al instante.',
    content: "<p className='mb-4'>Tener un CRM no tiene por qué ser costoso ni complejo. Con Notion y la integración correcta de WhatsApp, puedes centralizar tus contactos comerciales y recibir notificaciones instantáneas cada vez que entra un nuevo lead.</p><h3 className='text-xl font-bold mt-6 mb-3 text-zinc-950'>¿Cómo conectar ambos mundos?</h3><p className='mb-4'>El truco consiste en utilizar webhooks intermedios que conecten tu base de datos de Notion con la API de WhatsApp Business. De esta manera, cuando mueves una tarjeta de prospecto a la columna de 'Contactado', el sistema puede enviar un mensaje predeterminado al cliente automáticamente.</p><p className='mb-4'>Este enfoque híbrido de CRM combina la flexibilidad visual de Notion con la inmediatez de WhatsApp para aumentar tus tasas de cierre comerciales de manera sustancial.</p>",
    date: '02 Jun 2026',
    readTime: '8 min',
    publishedAt: '2026-06-02',
    homeSection: 'featured',
    featured: {
      order: 2,
      label: 'Guia clave',
      icon: 'book'
    },
    image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&q=80&w=800',
  },
  {
    id: 'por-que-tu-negocio-necesita-adn-visual',
    category: 'diseno-branding',
    categoryLabel: 'Diseño',
    formatLabel: 'Análisis',
    title: 'Por qué tu negocio necesita un ADN visual único',
    excerpt: 'La coherencia de marca reduce el costo de adquisición de clientes y genera autoridad inmediata. Estrategia de marca moderna.',
    content: "<p className='mb-4'>En un mercado saturado de plantillas genéricas, la coherencia de marca y un diseño premium no son lujos, son herramientas de conversión directa. Un ADN visual consistente reduce el costo de adquisición de tus clientes al generar confianza inmediata.</p><h3 className='text-xl font-bold mt-6 mb-3 text-zinc-950'>La regla de la primera impresión</h3><p className='mb-4'>Los usuarios juzgan la credibilidad de tu negocio en los primeros 3 segundos de cargar tu sitio web. Si tu tipografía, colores y composiciones lucen amateur, el prospecto asumirá que tu servicio también lo es. Trabajar en una identidad visual sólida y consistente es la base de cualquier estrategia de marketing digital exitosa.</p>",
    date: '28 May 2026',
    readTime: '6 min',
    publishedAt: '2026-05-28',
    homeSection: 'featured',
    featured: {
      order: 3,
      label: 'Analisis',
      icon: 'target'
    },
    image: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&q=80&w=800',
  },
  {
    id: 'agentes-autonomos-ia-productividad',
    category: 'inteligencia-artificial',
    categoryLabel: 'I. Artificial',
    formatLabel: 'Tendencia',
    title: 'Agentes autónomos de IA: El futuro de la productividad en 2026',
    excerpt: 'Los agentes ya no solo responden preguntas; ejecutan tareas operativas completas con criterio propio. Análisis de tendencias.',
    content: "<p className='mb-4'>Los chatbots de preguntas y respuestas son cosa del pasado. En 2026, los agentes autónomos de IA tienen la capacidad de ejecutar flujos completos de trabajo, interactuar con APIs externas, tomar decisiones lógicas y aprender de sus propios errores.</p><h3 className='text-xl font-bold mt-6 mb-3 text-zinc-950'>El impacto en los equipos operativos</h3><p className='mb-4'>Un agente de IA ahora puede revisar una bandeja de correo de soporte, clasificar las solicitudes, consultar la base de datos interna y responder con una solución personalizada de forma autónoma. La productividad de las empresas se está multiplicando gracias a estos copilotos autónomos.</p>",
    date: '25 May 2026',
    readTime: '4 min',
    publishedAt: '2026-05-25',
    homeSection: 'more',
    image: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&q=80&w=800',
  },
  {
    id: 'sops-notion-organizar-procesos-delegar',
    category: 'productividad',
    categoryLabel: 'Productividad',
    formatLabel: 'Guía',
    title: 'SOPs en Notion: Cómo organizar procesos para delegar sin caos',
    excerpt: 'Convierte la memoria de tu equipo en un sistema documentado y automatizado para dejar de depender de supervisión constante.',
    content: "<p className='mb-4'>Delegar tareas es la única forma de escalar un negocio, pero hacerlo sin procesos documentados (SOPs) solo genera caos y pérdida de calidad. En esta guía te enseñamos a administrar una base de conocimientos en Notion.</p><h3 className='text-xl font-bold mt-6 mb-3 text-zinc-950'>Estructura de un SOP efectivo:</h3><p className='mb-4'>Cada SOP debe responder 3 preguntas básicas de forma visual: ¿Qué se hace? ¿Cómo se hace? (con capturas o videos cortos) y ¿Qué hacer si algo sale mal? Notion es la plataforma perfecta para mantener estos documentos vivos y accesibles a todo tu equipo.</p>",
    date: '18 May 2026',
    readTime: '7 min',
    publishedAt: '2026-05-18',
    homeSection: 'more',
    image: 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&q=80&w=800',
  },
  {
    id: 'automatizacion-contenidos-ia-coherencia',
    category: 'marketing',
    categoryLabel: 'Marketing',
    formatLabel: 'Tutorial',
    title: 'Automatización de contenidos con IA sin perder coherencia',
    excerpt: 'Una metodología clara para generar copys y programar posts manteniendo intacta la voz y valores de tu marca.',
    content: "<p className='mb-4'>Automatizar la creación de contenido es tentador, pero el spam automatizado destruye la reputación de tu marca. Aquí te mostramos una metodología para usar IA como un amplificador creativo de tu voz real.</p><h3 className='text-xl font-bold mt-6 mb-3 text-zinc-950'>Manteniendo la voz de marca</h3><p className='mb-4'>El secreto está en entrenar a tu modelo de lenguaje con ejemplos exactos de tu estilo de escritura, tono de comunicación y valores. La IA debe encargarse del borrador inicial y del formato para diferentes canales, pero la curación final y el toque humano siguen siendo indispensables.</p>",
    date: '10 May 2026',
    readTime: '6 min',
    publishedAt: '2026-05-10',
    homeSection: 'more',
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=800',
  },
]

export const visibleArticles = isPublicSiteMode
  ? articles.filter((article) => article.public)
  : articles
