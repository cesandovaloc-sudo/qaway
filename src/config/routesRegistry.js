import {
  Home,
  Sparkles,
  PenTool,
  Layers,
  Cpu,
  Palette,
  FolderKanban,
  Globe,
  BookOpen,
  Shield,
  GraduationCap,
} from 'lucide-react'

// =========================================================================
// ESTRUCTURA JERÁRQUICA DE RUTAS CENTRALIZADA (MANDOS SUPERIORES -> HIJOS)
// Fuente única de verdad para el sistema de rutas del portal.
// =========================================================================
const baseHierarchicalRoutes = [
  // 0. PORTADA & PÁGINA DE INICIO
  {
    id: 'inicio',
    title: 'Página de Inicio Principal',
    path: '/',
    category: 'Inicio',
    icon: Home,
    badge: 'Producción',
    badgeType: 'public',
    summary: 'Portada institucional oficial con hero interactivo, servicios clave, propuesta de valor y manifiesto.',
    children: [
      {
        title: 'Portada Oficial Qaway Lab',
        path: '/',
        description: 'Página de aterrizaje principal del laboratorio con arquitectura modular.',
        tag: 'Home',
      },
      {
        title: 'Inicio Alternativo (V3 Cloud)',
        path: '/inicio-v3',
        description: 'Propuesta alternativa con diseño tecnológico para servicios cloud y hosting.',
        tag: 'Borrador V3',
      },
    ],
  },

  // 1. BLOG & SISTEMA EDITORIAL
  {
    id: 'blog-publico',
    title: 'Página de Blog',
    path: '/blog',
    category: 'Blog',
    icon: Sparkles,
    badge: 'Público',
    badgeType: 'public',
    summary: 'Portada pública del blog, artículos recomendados y navegación por pilares temáticos.',
    children: [
      {
        title: 'Categoría: Inteligencia Artificial',
        path: '/blog/inteligencia-artificial',
        description: 'Ideas, herramientas y criterio aplicado para entender la IA más allá del ruido.',
        tag: 'Pilar',
      },
      {
        title: 'Categoría: Productividad',
        path: '/blog/productividad',
        description: 'Sistemas, hábitos y recursos para trabajar con más claridad y menos fricción.',
        tag: 'Pilar',
      },
      {
        title: 'Categoría: Marketing',
        path: '/blog/marketing',
        description: 'Captación, contenidos, CRM y decisiones comerciales conectadas a negocio real.',
        tag: 'Pilar',
      },
      {
        title: 'Categoría: Diseño & Branding',
        path: '/blog/diseno-branding',
        description: 'Comunicación visual, identidad y percepción de marca con criterio digital.',
        tag: 'Pilar',
      },
      {
        title: 'Categoría: Automatización',
        path: '/blog/automatizacion',
        description: 'Workflows, integraciones y operaciones digitales que ahorran tiempo y errores.',
        tag: 'Pilar',
      },
      {
        title: 'Artículo: Google Calendar Dominado',
        path: '/blog/articulo/google-calendar-dominado-guia-productividad',
        description: 'Guía práctica para ordenar tu semana con bloques de tiempo y apoyo de IA.',
        tag: 'Artículo',
      },
      {
        title: 'Render Dinámico de Artículo',
        path: '/blog/articulo/:id',
        description: 'Plantilla de lectura con audio por voz secuencial y cálculo de tiempo de lectura.',
        tag: 'Template',
      },
    ],
  },
  {
    id: 'blog-editor',
    title: 'Editor de Blog & Consola Editorial',
    path: '/hub/blog-editor',
    category: 'Blog',
    icon: PenTool,
    badge: 'Consola Editorial',
    badgeType: 'hub',
    summary: 'Consola editorial WYSIWYG conectada a Supabase para redacción, vista previa y publicación sincronizada 1:1.',
    children: [
      {
        title: 'Crear Artículo Nuevo',
        path: '/editor/new',
        description: 'Lienzo en blanco con formato calibrado a 18px, interlineado 1.68 y ancho de 712px.',
        tag: 'WYSIWYG',
      },
      {
        title: 'Editor de Artículo Existente',
        path: '/editor/:id',
        description: 'Editor visual directo con auto-guardado y gestión de metadatos.',
        tag: 'WYSIWYG',
      },
      {
        title: 'Editor en Contexto de Hub',
        path: '/hub/blog-editor/editor/:id',
        description: 'Ruta interna anidada dentro del contenedor del Hub administrativo.',
        tag: 'Admin',
      },
    ],
  },

  // 2. QAWAY HUB
  {
    id: 'qaway-hub',
    title: 'Qaway Hub Central',
    path: '/hub',
    category: 'Qaway Hub',
    icon: Layers,
    badge: 'Hub Interno',
    badgeType: 'hub',
    summary: 'Consola central de operaciones y accesos a herramientas de gestión del equipo.',
    children: [
      {
        title: 'Portal de Acceso (Login de Hub)',
        path: '/login',
        description: 'Autenticación y puerta de acceso a la consola administrativa de Qaway Hub.',
        tag: 'Auth',
      },
      {
        title: 'Registro de Cuenta',
        path: '/registrarse',
        description: 'Formulario de alta para crear una cuenta nueva en la plataforma.',
        tag: 'Auth',
      },
      {
        title: 'CRM de Ventas & Leads',
        path: '/hub/crm',
        description: 'Bandeja de prospectos comerciales, estados de seguimiento y trazabilidad.',
        tag: 'CRM',
      },
      {
        title: 'Agentes de IA Responsable',
        path: '/hub/agentes',
        description: 'Configuración, entrenamiento, simulación y despliegue de agentes de IA consultivos conforme a la Ley 31814 y Google PAIR.',
        tag: 'Agentes IA',
      },
      {
        title: 'WABA CRM (WhatsApp Console)',
        path: '/hub/waba-crm',
        description: 'Bandeja centralizada de mensajería empresarial vía WhatsApp Cloud API.',
        tag: 'WhatsApp API',
      },
      {
        title: 'Gestor de Proyectos & Timelines',
        path: '/hub/gestor-proyectos',
        description: 'Panel de control de hitos, fases operativas y cronogramas de entrega.',
        tag: 'Gestión',
      },
      {
        title: 'Portal de Cliente (Dinámico)',
        path: '/portal/:slug',
        description: 'Visualizador de estado de proyecto y cronograma en vivo para clientes.',
        tag: 'Portal Cliente',
      },
      {
        title: 'Recorrido de Proyecto (Hitos Ágiles)',
        path: '/proyectos/recorrido/:slug',
        description: 'Visualizador interactivo de hitos, entregables y avances del proyecto.',
        tag: 'Recorrido',
      },
      {
        title: 'Analytics Studio & Dashboards',
        path: '/hub/analytics',
        description: 'Métricas de navegación, fuentes de tráfico, interacción y tasas de conversión.',
        tag: 'Analítica',
      },
      {
        title: 'Optimizador de Imágenes WebP',
        path: '/hub/optimizador-webp',
        description: 'Herramienta interactiva para comprimir y convertir imágenes PNG y JPG a WebP en el navegador.',
        tag: 'Herramienta Web',
      },
      {
        title: 'Descargador & Extractor de Instagram',
        path: '/hub/descargador-ig',
        description: 'Extractor y descargador multimedia de publicaciones y reels de Instagram.',
        tag: 'Herramienta IG',
      },
      {
        title: 'Marketing Studio',
        path: '/hub/marketing',
        description: 'Planificación editorial, lanzamientos de productos y campañas de contenido.',
        tag: 'Marketing',
      },
      {
        title: 'Biblioteca de Skills & Recursos',
        path: '/hub/biblioteca',
        description: 'Índice vivo de skills, herramientas y recursos del equipo para ubicar capacidades rápidamente.',
        tag: 'Biblioteca',
      },
      {
        title: 'Tienda Multi-tenant (Demo)',
        path: '/tienda/demo',
        description: 'Storefront multi-tenant: home, categorías, PDP y conexión con carrito/checkout existente.',
        tag: 'Tienda',
      },
    ],
  },

  // 3. SISTEMAS DIGITALES
  {
    id: 'sistemas-digitales',
    title: 'Sistemas Digitales',
    path: '/sistemas-digitales',
    category: 'Sistemas Digitales',
    icon: Cpu,
    badge: 'Servicios',
    badgeType: 'area',
    summary: 'Suite de soluciones tecnológicas para automatizar y escalar operaciones comerciales.',
    children: [
      {
        title: 'Automatización de Procesos',
        path: '/sistemas-digitales/automatizacion',
        description: 'Flujos sin código conectando Make, n8n, Zapier y OpenAI para ahorrar horas manuales.',
        tag: 'Workflows',
      },
      {
        title: 'Canales Digitales & Mensajería',
        path: '/sistemas-digitales/canales-digitales',
        description: 'Orquestación de WhatsApp API, correos transaccionales y soporte omnicanal.',
        tag: 'Mensajería',
      },
      {
        title: 'Webs & Landings de Alto Rendimiento',
        path: '/sistemas-digitales/webs-y-landings',
        description: 'Desarrollo web a medida con React, Vite y Tailwind enfocado en velocidad y conversión.',
        tag: 'Desarrollo',
      },
      {
        title: 'CRM, Datos & Dashboards',
        path: '/sistemas-digitales/crm-datos-dashboards',
        description: 'Modelado de bases de datos en Supabase y tableros interactivos para toma de decisiones.',
        tag: 'Datos',
      },
      {
        title: 'Agentes de IA Autónomos',
        path: '/sistemas-digitales/agentes-ia',
        description: 'Asistentes de IA contextuales entrenados con datos del negocio para soporte y ventas.',
        tag: 'Agentes IA',
      },
      {
        title: 'Herramientas Internas',
        path: '/sistemas-digitales/herramientas-internas',
        description: 'Paneles de administración y backoffices a medida para equipos operativos.',
        tag: 'Backoffice',
      },
      {
        title: 'Estrategia de Sistemas',
        path: '/sistemas-digitales/estrategia-digital',
        description: 'Diseño y optimización del stack tecnológico para escalar la infraestructura digital.',
        tag: 'Estrategia',
      },
    ],
  },

  // 4. ESTUDIO CREATIVO
  {
    id: 'estudio',
    title: 'Estudio Creativo',
    path: '/estudio',
    category: 'Estudio',
    icon: Palette,
    badge: 'Servicios',
    badgeType: 'area',
    summary: 'Dirección de arte, creación de identidad visual de marca y posicionamiento profesional.',
    children: [
      {
        title: 'Branding Digital',
        path: '/estudio/branding-digital',
        description: 'Sistemas de identidad visual, tipografía, paletas cromáticas y aplicaciones digitales.',
        tag: 'Identidad',
      },
      {
        title: 'Contenido Visual',
        path: '/estudio/contenido-visual',
        description: 'Producción multimedia, fotografía editorial y piezas para canales digitales.',
        tag: 'Audiovisual',
      },
      {
        title: 'Presencia Profesional',
        path: '/estudio/presencia-profesional',
        description: 'Posicionamiento estratégico para fundadores y ejecutivos en LinkedIn.',
        tag: 'Perfiles',
      },
      {
        title: 'Estrategia Digital (Estudio)',
        path: '/estudio/estrategia-digital',
        description: 'Planificación de marca y arquitectura de comunicación visual.',
        tag: 'Branding',
      },
      {
        title: 'Consultoría Estratégica',
        path: '/estudio/consultoria',
        description: 'Diagnóstico 1 a 1 y hoja de ruta para elevar la percepción comercial de la marca.',
        tag: 'Consultoría',
      },
      {
        title: 'Brief de Onboarding & Requerimientos',
        path: '/brief',
        description: 'Formulario interactivo de captura de requerimientos de marca y sistemas para nuevos clientes.',
        tag: 'Onboarding',
      },
    ],
  },

  // 5. PROYECTOS & DEMOS
  {
    id: 'proyectos',
    title: 'Catálogo de Proyectos',
    path: '/proyectos',
    category: 'Proyectos',
    icon: FolderKanban,
    badge: 'Portafolio',
    badgeType: 'demo',
    summary: 'Portafolio interactivo de sitios web, ecosistemas digitales y casos de éxito reales.',
    children: [
      {
        title: 'Vallet Asesoría Inmobiliaria',
        path: '/proyectos/vallet',
        description: 'Suite inmobiliaria completa con portada, buscador de propiedades y ficha de detalle.',
        tag: 'Inmobiliaria',
        isSuite: true,
        suiteBadge: 'Suite 3 páginas',
        subPages: [
          {
            title: 'Portada Inmobiliaria',
            path: '/proyectos/vallet',
            description: 'Portada principal con hero interactivo y servicios de asesoría.',
            tag: 'Home',
          },
          {
            title: 'Catálogo de Propiedades',
            path: '/proyectos/vallet/propiedades',
            description: 'Buscador y catálogo de cartera con filtros por modalidad y distrito.',
            tag: 'Catálogo',
          },
          {
            title: 'Ficha de Propiedad (Miraflores)',
            path: '/proyectos/vallet/propiedad/departamento-miraflores',
            description: 'Secuencia interactiva de detalle de propiedad, fotos y agendamiento.',
            tag: 'Ficha Detalle',
          },
        ],
      },
      {
        title: 'Horizonte Inmobiliaria',
        path: '/proyectos/horizonte',
        description: 'Ecosistema web con recorridos 3D y captación automatizada a WhatsApp.',
        tag: 'Inmobiliaria',
        isSuite: true,
        suiteBadge: 'Suite 2 versiones',
        subPages: [
          {
            title: 'Horizonte (Vista Interactiva)',
            path: '/proyectos/horizonte',
            description: 'Recorrido interactivo y catálogo visual 3D.',
            tag: 'Live Demo',
          },
          {
            title: 'Horizonte (Versión Producción)',
            path: '/proyectos/horizonte-real',
            description: 'Entorno de despliegue real optimizado.',
            tag: 'Producción',
          },
        ],
      },
      {
        title: 'Mesa Selecta',
        path: '/proyectos/mesa-selecta',
        description: 'Plataforma gastronómica con catálogo gourmet y blog editorial.',
        tag: 'Gastronomía',
      },
      {
        title: 'EPC Estudio Contable',
        path: '/proyectos/epc',
        description: 'Sitio corporativo y portal de servicios contables y tributarios.',
        tag: 'Finanzas',
      },
      {
        title: 'CoraVet Clínica Veterinaria',
        path: '/proyectos/coravet',
        description: 'Clínica veterinaria integral, UviVet y Pet Shop multi-tenant.',
        tag: 'Veterinaria',
      },
      {
        title: 'Panadería Josué',
        path: '/proyectos/panaderia-josue',
        description: 'E-commerce y vitrina de productos artesanales con pedidos directos.',
        tag: 'E-commerce',
      },
      {
        title: 'Áurea Skincare',
        path: '/proyectos/aurea-skincare',
        description: 'Tienda digital de cosmética y cuidado facial de alta gama.',
        tag: 'Skincare',
      },
      {
        title: 'Plantora',
        path: '/proyectos/plantora',
        description: 'Catálogo botánico y plataforma de comercio de plantas de interior.',
        tag: 'Botánica',
      },
      {
        title: 'Saniclick',
        path: '/proyectos/saniclick',
        description: 'Web de servicios de higiene industrial y desinfección profesional.',
        tag: 'Servicios',
      },
      {
        title: 'Dental Clinic',
        path: '/proyectos/dental',
        description: 'Portal odontológico con reserva de citas y catálogo de especialidades.',
        tag: 'Salud',
      },
    ],
  },

  // 6. LANDINGS DE CAPTACIÓN
  {
    id: 'landings',
    title: 'Directorio de Landings',
    path: '/landings',
    category: 'Landings',
    icon: Globe,
    badge: 'Conversión',
    badgeType: 'landing',
    summary: 'Embudos de captación publicitaria y páginas de venta de servicios específicos.',
    children: [
      {
        title: 'Landing: Desarrollo Web & Software',
        path: '/landings/desarrollo-web',
        description: 'Página principal de ventas para servicios de diseño y programación web.',
        tag: 'Core Sales',
      },
      {
        title: 'Landing: Sistema de Contenido en Notion',
        path: '/landings/sistema-contenido-notion',
        description: 'Oferta del gestor y calendario editorial automatizado en Notion.',
        tag: 'Notion',
      },
      {
        title: 'Landing: Identidad Visual & Branding',
        path: '/landings/identidad-visual',
        description: 'Página de captación para proyectos de rediseño e identidad corporativa.',
        tag: 'Branding',
      },
      {
        title: 'Landing: Servicios Contables',
        path: '/landings/contable',
        description: 'Embudo de conversión para asesoría tributaria y contable.',
        tag: 'Contable',
      },
      {
        title: 'Landing: Restauración Fotográfica',
        path: '/landings/restauracion-fotografica',
        description: 'Servicio de restauración y remasterización digital de fotos familiares con IA.',
        tag: 'Servicios',
      },
      {
        title: 'Landing: Restauración Fotográfica (V2)',
        path: '/landings/restauracion-fotografica2',
        description: 'Segunda versión experimental de la landing de restauración de fotos con IA.',
        tag: 'Variante 2',
      },
      {
        title: 'Landing: Fotografía para LinkedIn',
        path: '/landings/fotografia-linkedin',
        description: 'Sesiones de retrato ejecutivo para perfiles corporativos en LinkedIn.',
        tag: 'Fotografía',
      },
      {
        title: 'Landing: Inventario ERP & Comercial',
        path: '/landings/inventario',
        description: 'Página de venta del sistema de inventario del Hub (app Inventario).',
        tag: 'App Hub',
      },
    ],
  },

  // 7. RECURSOS & EBOOKS
  {
    id: 'recursos',
    title: 'Biblioteca de Recursos',
    path: '/recursos',
    category: 'Recursos',
    icon: BookOpen,
    badge: 'Público',
    badgeType: 'public',
    summary: 'Centro de descargas con guías prácticas, ebooks, checklists y plantillas de trabajo.',
    children: [
      {
        title: 'Guía: Primeros Flujos con IA',
        path: '/recursos/primeros-flujos-ia',
        description: 'Guía paso a paso para implementar tus primeras automatizaciones con IA.',
        tag: 'Guía Práctica',
      },
      {
        title: 'Script: Optimizador de Imágenes WebP (CLI)',
        path: '/recursos/optimizador-imagenes-webp',
        description: 'Script Node.js con motor Sharp para reducir hasta 95% el peso de imágenes sin pérdida visual.',
        tag: 'Script CLI',
      },
      {
        title: 'Ebook: Google Calendar Dominado',
        path: '/recursos/ebooks/google-calendar-dominado',
        description: 'Sistema operativo semanal para organizar tu tiempo con bloques y apoyo de IA.',
        tag: 'Ebook',
      },
      {
        title: 'Visor Dinámico de Recursos',
        path: '/recursos/:category',
        description: 'Filtrado dinámico por categoría y tipo de recurso descargable.',
        tag: 'Filtro',
      },
    ],
  },

  // 8. ACADEMY
  {
    id: 'academy',
    title: 'Qaway Academy (LMS Cursos & Certificaciones)',
    path: '/academy',
    category: 'Academy',
    icon: GraduationCap,
    badge: 'Dual Mode',
    badgeType: 'area',
    summary: 'Plataforma educativa con catálogo de cursos, aula virtual, reproductor interactivo de clases, panel de docente y administración.',
    children: [
      {
        title: 'Suite Qaway Academy LMS',
        path: '/academy',
        description: 'Ecosistema formativo completo: Catálogo público, aula de estudiantes, gestión de instructores y reportes ejecutivos.',
        tag: 'Suite LMS',
        isSuite: true,
        suiteBadge: 'Suite 20 Accesos',
        subPages: [
          { title: 'Catálogo de Cursos (Home)', path: '/academy', description: 'Portada principal con cursos destacados y buscador.' },
          { title: 'Explorador de Cursos', path: '/academy/cursos', description: 'Listado completo con filtros por categoría y nivel.' },
          { title: 'Ficha de Curso Detallada', path: '/academy/cursos/ia-para-negocios', description: 'Temario, instructor, requisitos y precio.' },
          { title: 'Login de Alumnos y Docentes', path: '/academy/acceder', description: 'Autenticación con email/contraseña y recuperación.' },
          { title: 'Registro de Estudiantes', path: '/academy/registro', description: 'Formulario de alta para nuevos alumnos.' },
          { title: 'Recuperar Contraseña', path: '/academy/recuperar', description: 'Flujo de reseteo de clave por correo electrónico.' },
          { title: 'Pasarela de Checkout', path: '/academy/checkout', description: 'Pantalla de compra y procesamiento de pago.' },
          { title: 'Aula Virtual / Mis Cursos', path: '/academy/panel', description: 'Dashboard del estudiante con cursos activos y progreso.' },
          { title: 'Hub de Curso Inscrito', path: '/academy/panel/cursos/ia-para-negocios', description: 'Visor de módulos, lecciones y material descargable.' },
          { title: 'Reproductor de Lección', path: '/academy/panel/cursos/ia-para-negocios/leccion/1', description: 'Reproductor de video interactivo con toma de notas.' },
          { title: 'Mis Certificados Verificables', path: '/academy/panel/certificados', description: 'Diplomas digitales con código QR de verificación.' },
          { title: 'Biblioteca de Recursos', path: '/academy/panel/recursos', description: 'Archivos, plantillas y prompts adjuntos a las clases.' },
          { title: 'Historial de Compras', path: '/academy/panel/compras', description: 'Comprobantes de pago y estado de suscripciones.' },
          { title: 'Configuración de Perfil', path: '/academy/panel/configuracion', description: 'Ajustes de cuenta, foto de perfil y preferencias.' },
          { title: 'Panel de Instructor (Docente)', path: '/academy/docente', description: 'Dashboard con métricas de alumnos activos e ingresos.' },
          { title: 'Gestión de Cursos Docente', path: '/academy/docente/cursos', description: 'Administración de contenidos y módulos impartidos.' },
          { title: 'Creador de Nuevo Curso', path: '/academy/docente/cursos/nuevo', description: 'Formulario para redactar temarios y subir clases.' },
          { title: 'Bandeja de Tareas y Feedback', path: '/academy/docente/tareas', description: 'Revisión y calificación de entregables de estudiantes.' },
          { title: 'Panel de Control Ejecutivo', path: '/academy/admin', description: 'Métricas globales de la academia, ingresos y actividad.' },
          { title: 'Auditoría de Pagos Admin', path: '/academy/admin/pagos', description: 'Monitoreo de transacciones e historial de ventas.' },
        ],
      },
      {
        title: 'Landing Legacy (Archivo)',
        path: '/academy-legacy',
        description: 'Versión estática previa con testimonios y presentación corporativa.',
        tag: 'Legacy',
      },
      {
        title: 'Bootcamp "Cero a Despliegue"',
        path: '/academy/bootcamp',
        description: 'Suite de 7 herramientas del bootcamp: landing, calculadora de costos, ficha de negocio, prompts, links, checklist y dashboard.',
        tag: 'Bootcamp',
        isSuite: true,
        suiteBadge: 'Bootcamp · 7 herramientas',
        subPages: [
          { title: 'Índice del Bootcamp', path: '/academy/bootcamp', description: 'Portada con acceso a las 7 herramientas.' },
          { title: 'Landing de Venta', path: '/academy/bootcamp/landing', description: 'Página comercial del bootcamp intensivo de 5 días.' },
          { title: 'Calculadora de Costos', path: '/academy/bootcamp/calculadora', description: 'Cotizador de productos y márgenes.' },
          { title: 'Ficha de Negocio', path: '/academy/bootcamp/ficha-negocio', description: 'Ficha guiada en 4 secciones con guardado local.' },
          { title: 'Biblioteca de Prompts', path: '/academy/bootcamp/prompts', description: 'Prompts de IA con búsqueda y copiado.' },
          { title: 'Links Verificados', path: '/academy/bootcamp/links', description: 'Directorio de enlaces útiles del bootcamp.' },
          { title: 'Checklist del Bootcamp', path: '/academy/bootcamp/checklist', description: 'Plan de acción de 5 días con progreso.' },
          { title: 'Dashboard del Bootcamp', path: '/academy/bootcamp/dashboard', description: 'Seguimiento del proyecto Cero a Despliegue.' },
        ],
      },
    ],
  },

  // 9. BRIEFS & FORMULARIOS
  {
    id: 'briefs-formularios',
    title: 'Briefs & Formularios Interactivos',
    path: '/formularios',
    category: 'Briefs & Formularios',
    icon: FolderKanban,
    badge: 'Interactivo',
    badgeType: 'demo',
    summary: 'Suite de formularios de captación, diagnóstico digital, cotizadores interactivos y wizards de onboarding.',
    children: [
      {
        title: 'Showcase de Formularios',
        path: '/formularios',
        description: 'Vitrina interactiva con todos los conceptos y prototipos de formularios dinámicos.',
        tag: 'Showcase',
      },
      {
        title: 'Test de Preparación Digital',
        path: '/formularios/test-preparacion-digital',
        description: 'Test interactivo para medir el nivel de madurez digital de empresas y profesionales.',
        tag: 'Test Digital',
      },
      {
        title: 'Diagnóstico Split Studio',
        path: '/formularios/diagnostico-split',
        description: 'Formulario en pantalla dividida con vista previa dinámica de respuestas.',
        tag: 'Split UI',
      },
      {
        title: 'Asistente Conversacional Hub',
        path: '/formularios/asistente-conversacional',
        description: 'Captura guiada paso a paso estilo chat interactivo con IA.',
        tag: 'Chatbot',
      },
      {
        title: 'Typeform Fluid Experience',
        path: '/formularios/typeform',
        description: 'Flujo inmersivo una pregunta a la vez con transiciones fluidas.',
        tag: 'Typeform',
      },
      {
        title: 'Trello Interactive Board',
        path: '/formularios/trello',
        description: 'Formulario con tablero kanban visual para priorización de requerimientos.',
        tag: 'Kanban',
      },
      {
        title: 'Notion Interactive Workspace',
        path: '/formularios/notion',
        description: 'Experiencia tipo workspace de Notion con bloques modulares.',
        tag: 'Workspace',
      },
      {
        title: 'Airbnb Wizard Card Deck',
        path: '/formularios/airbnb',
        description: 'Formulario estilo baraja de cartas con selector visual interactivo.',
        tag: 'Wizard',
      },
      {
        title: 'Brief de Branding & Onboarding',
        path: '/brief',
        description: 'Formulario de captura de requerimientos de marca e identidad corporativa.',
        tag: 'Briefing',
      },
    ],
  },
]

// =========================================================================
// MOTOR DE DETECCIÓN DINÁMICA DE RUTAS (VITE IMPORT.META.GLOB)
// Escanea automáticamente src/pages/ para descubrir nuevas páginas y sub-rutas.
// =========================================================================
const folderToCategoryMap = {
  '1-inicio': { category: 'Inicio', parentId: 'inicio' },
  '2-estudio': { category: 'Estudio', parentId: 'estudio' },
  '3-sistemas-digitales': { category: 'Sistemas Digitales', parentId: 'sistemas-digitales' },
  '4-academy': { category: 'Academy', parentId: 'academy' },
  '5-qaway-hub': { category: 'Qaway Hub', parentId: 'qaway-hub' },
  '6-recursos': { category: 'Recursos', parentId: 'recursos' },
  '7-blog': { category: 'Blog', parentId: 'blog-publico' },
  '8-landings': { category: 'Landings', parentId: 'landings' },
  '10-briefs': { category: 'Briefs & Formularios', parentId: 'briefs-formularios' },
  '11-proyectos': { category: 'Proyectos', parentId: 'proyectos' },
  '12-rutas': { category: 'Rutas', parentId: 'rutas' },
  'auth': { category: 'Seguridad', parentId: 'auth' },
}

function cleanTitle(rawName) {
  let name = rawName.replace(/\.(jsx|tsx)$/, '')
  name = name.replace(/^\d+[-_]?\s*/, '')
  name = name.replace(/Page$/, '')
  name = name.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]+/g, ' ')
  return name.trim() || rawName
}

function buildDynamicHierarchicalRoutes(baseRoutes) {
  // Clonar base para no mutar de forma destructiva
  const routes = baseRoutes.map((card) => ({
    ...card,
    children: [...(card.children || [])],
  }))

  try {
    // Escanear dinámicamente todos los archivos de páginas
    const rawModules = import.meta.glob([
      '/src/pages/**/*.{jsx,tsx}',
      '!/src/pages/**/components/**',
      '!/src/pages/**/docs/**',
      '!/src/pages/**/data/**',
      '!/src/pages/**/src/**',
      '!/src/pages/**/app/**',
      '!/src/pages/**/public/**',
      '!/src/pages/**/dist/**',
      '!/src/pages/**/node_modules/**',
      '!/src/pages/**/test/**',
      '!/src/pages/**/tests/**',
      // Landings de apps del Hub: se registran manualmente en el grupo `landings`
      // para que su slug público (/landings/<slug>) no dependa de la carpeta.
      '!/src/pages/8-landings/0-hub/**',
      // Shell del Hub, módulos internos del panel y onboarding: se registran a
      // mano en AppRouter; no deben generar tarjetas "Auto-detectado".
      '!/src/pages/5-qaway-hub/*.{jsx,tsx}',
      '!/src/pages/5-qaway-hub/panel/**',
      // Alta y acceso (onboarding, invitación y plantillas): son flujos de
      // usuario que se registran a mano en AppRouter; no generan tarjetas.
      '!/src/pages/5-qaway-hub/16-Alta_y_acceso/**',
      // Bootcamp "Cero a Despliegue": suite registrada a mano en la tarjeta
      // Academy; sus páginas no deben generar tarjetas "Auto-detectado".
      '!/src/pages/4-academy/3-bootcamp/**',
      // Agentes de IA Responsable: la entrada /hub/agentes se registra a mano
      // en la tarjeta Qaway Hub; no debe generar duplicados "Auto-detectado".
      '!/src/pages/5-qaway-hub/2-Agentes/**',
      // La portada pública de Agentes IA ya está registrada en la tarjeta
      // Sistemas Digitales; el escáner la duplicaba como /agentesia.
      '!/src/pages/3-sistemas-digitales/5-agentes-ia/AgentesIAPage.jsx',
    ])

    // Registrar todas las rutas ya existentes en la estructura base
    const existingPaths = new Set()
    routes.forEach((parent) => {
      existingPaths.add(parent.path)
      if (parent.children) {
        parent.children.forEach((c) => {
          existingPaths.add(c.path)
          if (c.subPages) {
            c.subPages.forEach((sp) => existingPaths.add(sp.path))
          }
        })
      }
    })

    // Analizar cada archivo detectado
    Object.keys(rawModules).forEach((fileKey) => {
      const relative = fileKey.replace(/^\/src\/pages\//, '')
      const parts = relative.split('/')
      const fileName = parts[parts.length - 1]

      // Ignorar layouts, contextos y archivos no principales
      if (
        fileName.includes('Layout') ||
        fileName.includes('Context') ||
        fileName.includes('NotFound') ||
        fileName.startsWith('_')
      ) {
        return
      }

      const topFolder = parts[0]?.toLowerCase() || ''
      const mapping = folderToCategoryMap[topFolder]
      // Buscar o crear la tarjeta padre
      let parentCard = mapping
        ? routes.find((r) => r.id === mapping.parentId || r.category === mapping.category)
        : routes.find((r) => r.title.toLowerCase().includes(topFolder))

      // Generar ruta estimada para la página
      let derivedPath = ''
      if (parentCard && parentCard.path) {
        const subParts = parts.slice(1, parts.length - 1)
        const cleanedSub = subParts.map((p) => {
          return p
            .replace(/^\d+[-_]?\s*/, '')
            .replace(/^qawaylab-/, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
        }).filter(Boolean)

        const isAppEntry =
          fileName.endsWith('AppPage.jsx') ||
          fileName.endsWith('AppPage.tsx') ||
          fileName.startsWith('Index.') ||
          (cleanedSub.length > 0 &&
            fileName.toLowerCase().replace(/page\.(jsx|tsx)$/, '').includes(cleanedSub[cleanedSub.length - 1]))

        if (isAppEntry && cleanedSub.length > 0) {
          const basePath = parentCard.path === '/' ? '' : parentCard.path
          derivedPath = `${basePath}/${cleanedSub.join('/')}`
        } else {
          const cleanFile = fileName
            .replace(/\.(jsx|tsx)$/, '')
            .replace(/^\d+[-_]?\s*/, '')
            .replace(/Page$/, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
          const combined = [...cleanedSub, cleanFile].filter(Boolean)
          const basePath = parentCard.path === '/' ? '' : parentCard.path
          derivedPath = `${basePath}/${combined.join('/')}`
        }
      } else {
        const cleanParts = parts.map((p) => {
          let clean = p.replace(/\.(jsx|tsx)$/, '')
          clean = clean.replace(/^\d+[-_]?\s*/, '')
          clean = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
          return clean
        }).filter(Boolean)
        derivedPath = '/' + cleanParts.join('/')
      }

      // Si ya está registrada en la suite o en children, omitir
      if (existingPaths.has(derivedPath)) {
        return
      }

      if (parentCard) {
        const displayTitle = fileName.endsWith('AppPage.jsx') || fileName.endsWith('AppPage.tsx')
          ? cleanTitle(fileName).replace(/App$/, '').trim() || cleanTitle(fileName)
          : cleanTitle(fileName)

        parentCard.children.push({
          title: displayTitle,
          path: derivedPath,
          description: `Página detectada automáticamente en ${relative}.`,
          tag: 'Auto-detectado',
        })
        existingPaths.add(derivedPath)
      } else if (parts.length > 1) {
        // Si es una carpeta nueva de primer nivel, crear tarjeta padre automáticamente
        const newCategory = cleanTitle(parts[0])
        // `cleanParts` sólo existe en la rama sin parentCard; aquí se recalcula
        // el slug de la carpeta de primer nivel para el id automático.
        const autoId = parts[0]
          .replace(/^\d+[-_]?\s*/, '')
          .replace(/^qawaylab-/, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
        const newParent = {
          id: `auto-${autoId || 'seccion'}`,
          title: newCategory,
          path: derivedPath,
          category: newCategory,
          icon: FolderKanban,
          badge: 'Auto-detectado',
          badgeType: 'area',
          summary: `Sección detectada automáticamente desde src/pages/${parts[0]}.`,
          children: [
            {
              title: cleanTitle(fileName),
              path: derivedPath,
              description: `Página detectada automáticamente en ${relative}.`,
              tag: 'Auto-detectado',
            },
          ],
        }
        routes.push(newParent)
        existingPaths.add(derivedPath)
      }
    })
  } catch (err) {
    console.warn('[routesRegistry] No se pudo ejecutar el escaneo dinámico:', err)
  }

  return routes
}

export const hierarchicalRoutes = buildDynamicHierarchicalRoutes(baseHierarchicalRoutes)

export const categoriesList = Array.from(
  new Set([
    'Todos',
    ...hierarchicalRoutes.map((r) => r.category),
    'Inicio',
    'Estudio',
    'Sistemas Digitales',
    'Proyectos',
    'Blog',
    'Recursos',
    'Briefs & Formularios',
    'Academy',
    'Qaway Hub',
    'Landings',
  ])
)

