import { useState, useEffect, useRef } from 'react';
import api from '../api/axios';
import { formatCurrency } from '../utils';

/* ── Modal para ver detalle de factura ── */
function InvoiceModal({ saleId, onClose }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchInvoice = async () => {
            try {
                const res = await api.get(`/sales/${saleId}`);
                setData(res.data);
            } catch (err) {
                setError('No se pudo cargar la factura');
            } finally {
                setLoading(false);
            }
        };
        fetchInvoice();
    }, [saleId]);

    return (
        <div style={overlayStyle}>
            <div className="card" style={modalStyle}>
                <div className="flex justify-between items-center" style={{ marginBottom: '1rem' }}>
                    <h2>🧾 Detalle de Factura</h2>
                    <button className="btn btn-outline btn-sm" onClick={onClose}>✕ Cerrar</button>
                </div>

                {loading && <p>Cargando...</p>}
                {error && <div className="alert alert-error">{error}</div>}

                {data && (
                    <>
                        <div style={infoGrid}>
                            <div><strong>Factura N°:</strong> {data.sale.invoice_number}</div>
                            <div><strong>Fecha:</strong> {new Date(data.sale.created_at).toLocaleString()}</div>
                            <div><strong>Vendedor:</strong> {data.sale.username}</div>
                            <div><strong>Total:</strong> ${formatCurrency(data.sale.total_amount)}</div>
                        </div>

                        <div className="table-container" style={{ marginTop: '1rem' }}>
                            <table>
                                <thead>
                                    <tr>
                                        <th>Producto</th>
                                        <th>Precio Venta</th>
                                        <th>Cantidad</th>
                                        <th>Subtotal</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.items.map(item => (
                                        <tr key={item.id}>
                                            <td>{item.product_name}</td>
                                            <td>${formatCurrency(item.sale_price)}</td>
                                            <td>{item.quantity}</td>
                                            <td>${formatCurrency(item.total_price)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

/* ── Componente principal Sales ── */
export default function Sales() {
    const [products, setProducts] = useState([]);
    const [cart, setCart] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [quantity, setQuantity] = useState(1);
    const [sales, setSales] = useState([]);
    const [view, setView] = useState('new');
    const [selectedInvoice, setSelectedInvoice] = useState(null);
    const [notification, setNotification] = useState(null);

    const searchRef = useRef(null);
    const timerRef = useRef(null);

    const fetchProducts = async () => {
        const res = await api.get('/products');
        setProducts(res.data);
    };

    const fetchSales = async () => {
        const res = await api.get('/sales');
        setSales(res.data);
    };

    useEffect(() => { fetchProducts(); fetchSales(); }, []);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (searchRef.current && !searchRef.current.contains(e.target)) {
                setSearchTerm('');
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Limpiar timer al desmontar
    useEffect(() => {
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    const showNotification = (type, message) => {
        if (timerRef.current) clearTimeout(timerRef.current);
        setNotification({ type, message });
        timerRef.current = setTimeout(() => setNotification(null), 5000);
    };

    const filteredProducts = products.filter(p =>
        p.stock > 0 &&
        p.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const addToCart = (product) => {
        if (!product || quantity < 1) return;
        const existing = cart.find(item => item.product_id === product.id);
        if (existing) {
            setCart(cart.map(item =>
                item.product_id === product.id
                    ? { ...item, quantity: item.quantity + quantity }
                    : item
            ));
        } else {
            setCart([...cart, {
                product_id: product.id,
                name: product.name,
                price: product.sale_price,
                quantity
            }]);
        }
        setSearchTerm('');
        setQuantity(1);
    };

    const removeFromCart = (productId) => {
        setCart(cart.filter(item => item.product_id !== productId));
    };

    const checkout = async () => {
        if (cart.length === 0) {
            showNotification('error', 'Agrega productos al carrito');
            return;
        }
        try {
            const items = cart.map(i => ({ product_id: i.product_id, quantity: i.quantity }));
            const res = await api.post('/sales', { items });
            showNotification('success', `✅ Factura ${res.data.invoice_number} creada. Total: $${formatCurrency(res.data.total_amount)}`);
            setCart([]);
            fetchProducts();
            fetchSales();
        } catch (err) {
            showNotification('error', err.response?.data?.error || 'Error al crear venta');
        }
    };

    return (
        <div>
            {/* Notificación */}
            {notification && (
                <div className={`alert ${notification.type === 'success' ? 'alert-success' : 'alert-error'}`}>
                    {notification.message}
                </div>
            )}

            <div className="flex gap-2 mb-2">
                <button
                    className={`btn ${view === 'new' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setView('new')}
                >
                    🛒 Nueva Venta
                </button>
                <button
                    className={`btn ${view === 'history' ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setView('history')}
                >
                    📋 Historial
                </button>
            </div>

            {view === 'new' && (
                <>
                    <div className="card">
                        <div className="card-header">
                            <h2>Nueva Venta</h2>
                        </div>

                        <div className="flex flex-wrap gap-2 items-center" style={{ marginBottom: '1rem' }}>
                            <div style={{ position: 'relative', flex: 1, minWidth: '250px' }} ref={searchRef}>
                                <input
                                    type="text"
                                    className="form-control w-full"
                                    placeholder="🔍 Buscar producto por nombre..."
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                />
                                {searchTerm && (
                                    <ul style={dropdownStyle}>
                                        {filteredProducts.length === 0 ? (
                                            <li style={dropdownItemStyle}>Sin resultados</li>
                                        ) : (
                                            filteredProducts.map(p => (
                                                <li
                                                    key={p.id}
                                                    style={dropdownItemStyle}
                                                    onMouseDown={() => addToCart(p)}
                                                >
                                                    <div style={{ fontWeight: 500 }}>{p.name}</div>
                                                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                                        Stock: {p.stock} | ${formatCurrency(p.sale_price)}
                                                    </div>
                                                </li>
                                            ))
                                        )}
                                    </ul>
                                )}
                            </div>
                            <input
                                type="number"
                                min="1"
                                className="form-control"
                                value={quantity}
                                onChange={e => setQuantity(parseInt(e.target.value) || 1)}
                                style={{ width: '80px' }}
                                placeholder="Cant."
                            />
                        </div>
                    </div>

                    {cart.length > 0 && (
                        <div className="card">
                            <h3 style={{ marginBottom: '1rem' }}>Productos en carrito</h3>
                            <div className="table-container">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Producto</th>
                                            <th>Precio</th>
                                            <th>Cant.</th>
                                            <th>Subtotal</th>
                                            <th></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {cart.map(item => (
                                            <tr key={item.product_id}>
                                                <td>{item.name}</td>
                                                <td>${formatCurrency(item.price)}</td>
                                                <td>{item.quantity}</td>
                                                <td>${formatCurrency(item.price * item.quantity)}</td>
                                                <td>
                                                    <button
                                                        className="btn btn-danger btn-sm"
                                                        onClick={() => removeFromCart(item.product_id)}
                                                    >
                                                        ✕
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className="flex justify-between items-center mt-2">
                                <h3>
                                    Total:{' '}
                                    <span style={{ color: 'var(--accent)' }}>
                                        ${formatCurrency(
                                            cart.reduce((sum, i) => sum + i.price * i.quantity, 0)
                                        )}
                                    </span>
                                </h3>
                                <button
                                    className="btn btn-primary"
                                    style={{ padding: '0.75rem 2rem' }}
                                    onClick={checkout}
                                >
                                    Facturar Venta
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}

            {view === 'history' && (
                <div className="card">
                    <div className="card-header">
                        <h2>Historial de Facturas</h2>
                    </div>
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>N° Factura</th>
                                    <th>Fecha</th>
                                    <th>Vendedor</th>
                                    <th>Total</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {sales.map(s => (
                                    <tr key={s.id}>
                                        <td><span className="badge badge-success">{s.invoice_number}</span></td>
                                        <td>{new Date(s.created_at).toLocaleString()}</td>
                                        <td>{s.username}</td>
                                        <td>${formatCurrency(s.total_amount)}</td>
                                        <td>
                                            <button
                                                className="btn btn-outline btn-sm"
                                                onClick={() => setSelectedInvoice(s.id)}
                                            >
                                                Ver Detalle
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {sales.length === 0 && (
                                    <tr>
                                        <td colSpan="5" className="text-center">No hay facturas registradas</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {selectedInvoice && (
                <InvoiceModal
                    saleId={selectedInvoice}
                    onClose={() => setSelectedInvoice(null)}
                />
            )}
        </div>
    );
}


/* ── Estilos locales ── */
const overlayStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
    backdropFilter: 'blur(2px)',
};

const modalStyle = {
    width: '90%',
    maxWidth: '700px',
    maxHeight: '80vh',
    overflowY: 'auto',
    padding: '2rem',
    animation: 'slideUp 0.2s ease',
};

const infoGrid = {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '0.5rem',
    background: 'var(--bg)',
    padding: '1rem',
    borderRadius: 'var(--radius)',
    marginBottom: '0.5rem',
};

const dropdownStyle = {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    background: 'white',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius)',
    boxShadow: 'var(--shadow-md)',
    zIndex: 20,
    maxHeight: '200px',
    overflowY: 'auto',
    listStyle: 'none',
    padding: 0,
    margin: '4px 0 0 0',
};

const dropdownItemStyle = {
    padding: '0.6rem 1rem',
    cursor: 'pointer',
    borderBottom: '1px solid var(--border)',
    transition: 'background 0.1s',
};

// Efecto hover se manejará con CSS global agregando:
// ul li:hover { background: var(--bg); }