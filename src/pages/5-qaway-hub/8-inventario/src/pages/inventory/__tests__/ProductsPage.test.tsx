import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import ProductsPage from '@/pages/inventory/ProductsPage'
import { productService } from '@/services/productService'
import type { Product } from '@/types'

vi.mock('@/services/productService', () => ({
  productService: {
    getProducts: vi.fn(),
    createProduct: vi.fn(),
    updateProduct: vi.fn(),
    deleteProduct: vi.fn(),
  },
}))

vi.mock('@/components/products/ProductImport', () => ({
  default: ({ onImported }: { onImported: (count: number) => void }) => (
    <div data-testid="product-import">
      <button onClick={() => onImported(2)}>Simular importación</button>
    </div>
  ),
}))

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'prod-1',
    sku: 'ZAP-001',
    name: 'Zapatillas Running Pro',
    slug: 'zapatillas-running-pro',
    description: 'Zapatillas ligeras',
    category_id: null,
    subcategory_id: null,
    brand: 'Nike',
    type: 'simple',
    status: 'active',
    condition: 9,
    unit: 'unidad',
    stock: 0,
    min_stock: 0,
    location_id: null,
    cost: null,
    base_price: 249.9,
    commercial_status: 'available',
    notes: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  }
}

function mockProducts(products: Product[]) {
  vi.mocked(productService.getProducts).mockResolvedValue({
    data: products,
    total: products.length,
    page: 1,
    per_page: 20,
    total_pages: 1,
  })
}

function renderPage() {
  return render(
    <MemoryRouter>
      <ProductsPage />
    </MemoryRouter>,
  )
}

describe('ProductsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockProducts([makeProduct()])
  })

  it('renderiza el header con el conteo, la tabla por defecto y las acciones', async () => {
    const { container } = renderPage()

    expect(screen.getByRole('heading', { name: 'Productos' })).toBeInTheDocument()
    expect(await screen.findByText('1 productos en tu inventario.')).toBeInTheDocument()

    // Vista lista por defecto: tabla con el producto y sin grilla de tarjetas
    const table = screen.getByRole('table')
    expect(within(table).getByText('Zapatillas Running Pro')).toBeInTheDocument()
    expect(within(table).getByText('ZAP-001')).toBeInTheDocument()
    expect(container.querySelector('.pxp-grid')).not.toBeInTheDocument()

    // Acciones del header
    expect(screen.getByRole('button', { name: 'Importar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Exportar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Capturar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nuevo producto' })).toBeInTheDocument()
  })

  it('alterna entre vista tabla y grid', async () => {
    const user = userEvent.setup()
    const { container } = renderPage()

    await screen.findByText('1 productos en tu inventario.')
    expect(screen.getByRole('table')).toBeInTheDocument()

    await user.click(screen.getByTitle('Vista de tarjetas'))
    expect(container.querySelector('.pxp-grid')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()

    await user.click(screen.getByTitle('Vista de lista'))
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(container.querySelector('.pxp-grid')).not.toBeInTheDocument()
  })

  it('la búsqueda filtra la tabla por nombre o SKU', async () => {
    const user = userEvent.setup()
    mockProducts([
      makeProduct(),
      makeProduct({ id: 'prod-2', sku: 'MED-001', name: 'Medias Deportivas' }),
    ])

    renderPage()

    await screen.findByText('2 productos en tu inventario.')
    expect(screen.getByText('Medias Deportivas')).toBeInTheDocument()

    await user.type(screen.getByPlaceholderText('Buscar por nombre, SKU o código...'), 'zapatillas')

    expect(screen.getByText('Zapatillas Running Pro')).toBeInTheDocument()
    expect(screen.queryByText('Medias Deportivas')).not.toBeInTheDocument()
    expect(screen.getByText('Mostrando 1 a 1 de 1 productos')).toBeInTheDocument()
  })

  it('abre los filtros adicionales, aplica el estado comercial y los limpia', async () => {
    const user = userEvent.setup()
    mockProducts([
      makeProduct({ id: 'prod-1', sku: 'ZAP-001', name: 'Zapatillas Running Pro', stock: 0 }),
      makeProduct({ id: 'prod-2', sku: 'MED-001', name: 'Medias Deportivas', stock: 25 }),
    ])

    renderPage()

    await screen.findByText('2 productos en tu inventario.')

    await user.click(screen.getByRole('button', { name: 'Más filtros' }))
    expect(screen.getByText('Estado Comercial')).toBeInTheDocument()

    // El primer selector del panel de filtros es Estado Comercial (por defecto "Todos")
    await user.click(screen.getByRole('button', { name: 'Todos' }))
    await user.click(screen.getByRole('button', { name: 'Sin stock' }))

    expect(screen.getByText('Zapatillas Running Pro')).toBeInTheDocument()
    expect(screen.queryByText('Medias Deportivas')).not.toBeInTheDocument()
    expect(screen.getByText('Mostrando 1 a 1 de 1 productos')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cancelar / Limpiar' }))

    expect(screen.getByText('Medias Deportivas')).toBeInTheDocument()
    expect(screen.getByText('Mostrando 1 a 2 de 2 productos')).toBeInTheDocument()
  })

  it('con paginación muestra el rango y navega entre páginas', async () => {
    const user = userEvent.setup()
    const many = Array.from({ length: 15 }, (_, i) =>
      makeProduct({
        id: `prod-${i + 1}`,
        sku: `SKU-${i + 1}`,
        name: `Producto ${i + 1}`,
        stock: 5,
      }),
    )
    mockProducts(many)

    renderPage()

    await screen.findByText('15 productos en tu inventario.')
    expect(screen.getByText('Mostrando 1 a 10 de 15 productos')).toBeInTheDocument()
    expect(screen.queryByText('Producto 11')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '›' }))
    expect(screen.getByText('Mostrando 11 a 15 de 15 productos')).toBeInTheDocument()
    expect(screen.getByText('Producto 15')).toBeInTheDocument()
    expect(screen.queryByText('Producto 1')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '‹' }))
    expect(screen.getByText('Mostrando 1 a 10 de 15 productos')).toBeInTheDocument()
  })

  it('el botón Importar abre el modal y al importar recarga los productos', async () => {
    const user = userEvent.setup()
    renderPage()

    await screen.findByText('1 productos en tu inventario.')
    expect(productService.getProducts).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: 'Importar' }))
    expect(screen.getByTestId('product-import')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Simular importación' }))
    await waitFor(() => expect(productService.getProducts).toHaveBeenCalledTimes(2))
  })
})
