// Detalle de articulo: capa azul sobre el detalle naranja heredado.
// El componente heredado aporta todo el contenido (fetch a Supabase, fallback
// local, sanitizado y titulo del documento); esta capa solo le pone el shell
// compartido para que la pagina no renderice el navbar/footer clasicos.
import ArticleDetailPageLegacy from './ArticleDetailPageLegacy'
import WebV2Layout from '@/pages/14-web-v2/shared/WebV2Layout'

// El detalle azul hereda el navbar naranja-free: WebV2Layout aporta
// NavbarV2 + FooterV2, por eso esta pagina se monta fuera de <Layout />.
export default function ArticleDetailPage() {
  return (
    <WebV2Layout>
      <ArticleDetailPageLegacy />
    </WebV2Layout>
  )
}
