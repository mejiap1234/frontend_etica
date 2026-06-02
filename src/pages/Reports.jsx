import { useState, useEffect } from 'react';
import api from '../api/axios';
import { formatCurrency, formatInteger } from '../utils';

export default function Reports() {
    const [start, setStart] = useState('');
    const [end, setEnd] = useState('');
    const [summary, setSummary] = useState(null);
    const [topProducts, setTopProducts] = useState([]);
    const [products, setProducts] = useState([]);
    const [sales, setSales] = useState([]);
    const [message, setMessage] = useState('');

    const getPeriodText = () => {
        if (start && end) return `📅 ${start} al ${end}`;
        if (start) return `📅 Desde ${start}`;
        if (end) return `📅 Hasta ${end}`;
        return '📅 Todo el histórico';
    };

    // Cargar todos los datos al montar o al cambiar fechas
    const loadData = async () => {
        setMessage('');
        try {
            const params = {};
            if (start) params.start = start;
            if (end) params.end = end;

            const [summaryRes, topRes, productsRes, salesRes] = await Promise.all([
                api.get('/reports/summary', { params }),
                api.get('/reports/top-products', { params: { ...params, limit: 10 } }),
                api.get('/products'),
                api.get('/sales')
            ]);
            setSummary(summaryRes.data);
            setTopProducts(topRes.data);
            setProducts(productsRes.data);
            setSales(salesRes.data);
        } catch (err) {
            setMessage('Error al cargar reportes. Verifica la conexión.');
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    // Calcular margen por producto
    const getProductMargin = (product) => {
        if (!product) return 0;
        return product.sale_price - product.purchase_price;
    };

    // Filtrar ventas según fechas seleccionadas (opcional, si quieres que la tabla de últimas ventas también respete el filtro)
    const filteredSales = sales.filter(s => {
        if (!start && !end) return true;
        const saleDate = new Date(s.created_at);
        if (start && !end) return saleDate >= new Date(start);
        if (!start && end) return saleDate <= new Date(end);
        return saleDate >= new Date(start) && saleDate <= new Date(end);
    }).slice(0, 10); // últimas 10

    // Stock bajo (umbral <= 5)
    const lowStockProducts = products.filter(p => p.stock <= 5);

    return (
        <div>
            {/* Filtros */}
            <div className="card">
                <div className="card-header">
                    <h2>📊 Dashboard de Reportes</h2>
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Desde</label>
                        <input type="date" className="form-control" value={start} onChange={e => setStart(e.target.value)} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Hasta</label>
                        <input type="date" className="form-control" value={end} onChange={e => setEnd(e.target.value)} />
                    </div>
                    <button className="btn btn-primary" style={{ alignSelf: 'flex-end' }} onClick={loadData}>
                        Actualizar
                    </button>
                </div>
                {message && <div className="alert alert-error mt-2">{message}</div>}
            </div>

            {/* Resumen financiero rápido */}
            {summary && (
                <div className="card" style={{ marginTop: '1rem' }}>
                    <div className="flex justify-between items-center" style={{ marginBottom: '1rem' }}>
                        <h3>Resumen Financiero</h3>
                        <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{getPeriodText()}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <div className="card" style={{ flex: 1, minWidth: '180px', background: '#f0fdf4', borderColor: '#dcfce7' }}>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>💰 Ingresos</p>
                            <h2 style={{ color: 'var(--success)' }}>${formatCurrency(summary.total_income)}</h2>
                        </div>
                        <div className="card" style={{ flex: 1, minWidth: '180px', background: '#fef2f2', borderColor: '#fee2e2' }}>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>📉 Egresos</p>
                            <h2 style={{ color: 'var(--danger)' }}>${formatCurrency(summary.total_expense)}</h2>
                        </div>
                        <div className="card" style={{ flex: 1, minWidth: '180px', background: '#eff6ff', borderColor: '#bfdbfe' }}>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>📈 Ganancia Neta</p>
                            <h2 style={{ color: summary.profit >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                                ${formatCurrency(summary.profit)}
                            </h2>
                        </div>
                        <div className="card" style={{ flex: 1, minWidth: '180px', background: '#f8fafc', borderColor: '#e2e8f0' }}>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>📦 Transacciones</p>
                            <h2>{filteredSales.length}</h2>
                        </div>
                    </div>
                </div>
            )}

            {/* Dos columnas: productos + alertas stock */}
            <div className="flex flex-wrap gap-2" style={{ marginTop: '1rem' }}>
                {/* Tabla de todos los productos con margen */}
                <div className="card" style={{ flex: 2, minWidth: '400px' }}>
                    <h3 style={{ marginBottom: '1rem' }}>📋 Productos y Rentabilidad</h3>
                    <div className="table-container">
                        <table>
                           <thead>
    <tr>
        <th>ID</th>
        <th>Producto</th>
        <th>P. Compra</th>
        <th>P. Venta</th>
        <th>Margen</th>
        <th>Stock</th>
    </tr>
</thead>
<tbody>
    {products.map(p => {
        const margin = getProductMargin(p);
        return (
            <tr key={p.id}>
                <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{p.id}</td>
                <td><strong>{p.name}</strong></td>
                <td>${formatCurrency(p.purchase_price)}</td>
                <td>${formatCurrency(p.sale_price)}</td>
                <td style={{ color: margin > 0 ? 'var(--success)' : 'var(--danger)' }}>
                    ${formatCurrency(margin)}
                </td>
                <td>{formatInteger(p.stock)}</td>
            </tr>
        );
    })}
    {products.length === 0 && (
        <tr><td colSpan="6" className="text-center">No hay productos</td></tr>
    )}
</tbody>
                        </table>
                    </div>
                </div>

                {/* Alertas de stock bajo */}
                <div className="card" style={{ flex: 1, minWidth: '250px' }}>
                    <h3 style={{ marginBottom: '1rem' }}>⚠️ Stock Bajo (≤5)</h3>
                    {lowStockProducts.length === 0 ? (
                        <p style={{ color: 'var(--text-secondary)' }}>Todos los productos tienen stock suficiente.</p>
                    ) : (
                        <ul style={{ listStyle: 'none', padding: 0 }}>
                            {lowStockProducts.map(p => (
                                <li key={p.id} style={{ padding: '0.5rem', borderBottom: '1px solid var(--border)' }}>
                                    <strong>{p.name}</strong> — {p.stock} unidades
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>

            {/* Top productos vendidos */}
            {topProducts.length > 0 && (
                <div className="card" style={{ marginTop: '1rem' }}>
                    <h3 style={{ marginBottom: '1rem' }}>🏆 Productos Más Vendidos</h3>
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr><th>Producto</th><th>Cantidad Vendida</th></tr>
                            </thead>
                            <tbody>
                                {topProducts.map((p, i) => (
                                    <tr key={i}>
                                        <td>{p.product_name}</td>
                                        <td><span className="badge badge-success">{p.total_sold}</span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Últimas ventas */}
            <div className="card" style={{ marginTop: '1rem' }}>
                <h3 style={{ marginBottom: '1rem' }}>🕒 Últimas Ventas</h3>
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Factura</th>
                                <th>Fecha</th>
                                <th>Vendedor</th>
                                <th>Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredSales.map(s => (
                                <tr key={s.id}>
                                    <td><span className="badge badge-success">{s.invoice_number}</span></td>
                                    <td>{new Date(s.created_at).toLocaleString()}</td>
                                    <td>{s.username}</td>
                                    <td>${formatCurrency(s.total_amount)}</td>
                                </tr>
                            ))}
                            {filteredSales.length === 0 && (
                                <tr><td colSpan="4" className="text-center">No hay ventas en este período</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}