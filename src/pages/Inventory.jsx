import { useState, useEffect } from 'react';
import api from '../api/axios';
import { formatCurrency, formatInteger } from '../utils';

export default function Inventory() {
    const [products, setProducts] = useState([]);
    const [form, setForm] = useState({ name: '', purchase_price: '', sale_price: '', stock: '' });
    const [editingId, setEditingId] = useState(null);
    const [error, setError] = useState('');

    const fetchProducts = async () => {
        try {
            const res = await api.get('/products');
            setProducts(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => { fetchProducts(); }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const data = {
            name: form.name,
            purchase_price: parseFloat(form.purchase_price),
            sale_price: parseFloat(form.sale_price),
            stock: parseInt(form.stock)
        };
        try {
            if (editingId) {
                await api.put(`/products/${editingId}`, data);
            } else {
                await api.post('/products', data);
            }
            setForm({ name: '', purchase_price: '', sale_price: '', stock: '' });
            setEditingId(null);
            fetchProducts();
        } catch (err) {
            setError(err.response?.data?.error || 'Error al guardar');
        }
    };

    const handleEdit = (p) => {
        setForm({ name: p.name, purchase_price: p.purchase_price, sale_price: p.sale_price, stock: p.stock });
        setEditingId(p.id);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDelete = async (id) => {
        if (window.confirm('¿Eliminar producto? No afectará facturas anteriores.')) {
            await api.delete(`/products/${id}`);
            fetchProducts();
        }
    };

    return (
        <div>
            <div className="card">
                <div className="card-header">
                    <h2>📦 Inventario de Productos</h2>
                </div>
                {error && <div className="alert alert-error">{error}</div>}
                <form onSubmit={handleSubmit} className="flex flex-wrap gap-2 items-center mb-2">
                    <input
                        className="form-control"
                        style={{ maxWidth: '200px' }}
                        placeholder="Nombre"
                        value={form.name}
                        onChange={e => setForm({...form, name: e.target.value})}
                        required
                    />
                    <input
                        className="form-control"
                        style={{ maxWidth: '140px' }}
                        type="number"
                        step="0.01"
                        placeholder="P. Compra"
                        value={form.purchase_price}
                        onChange={e => setForm({...form, purchase_price: e.target.value})}
                        required
                    />
                    <input
                        className="form-control"
                        style={{ maxWidth: '140px' }}
                        type="number"
                        step="0.01"
                        placeholder="P. Venta"
                        value={form.sale_price}
                        onChange={e => setForm({...form, sale_price: e.target.value})}
                        required
                    />
                    <input
                        className="form-control"
                        style={{ maxWidth: '120px' }}
                        type="number"
                        placeholder="Stock"
                        value={form.stock}
                        onChange={e => setForm({...form, stock: e.target.value})}
                        required
                    />
                    <button type="submit" className="btn btn-primary">
                        {editingId ? 'Actualizar' : 'Agregar'}
                    </button>
                    {editingId && (
                        <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => {
                                setEditingId(null);
                                setForm({ name: '', purchase_price: '', sale_price: '', stock: '' });
                            }}
                        >
                            Cancelar
                        </button>
                    )}
                </form>
            </div>

            <div className="card">
                <div className="table-container">
                    <table>
                       <thead>
    <tr>
        <th>ID</th>
        <th>Producto</th>
        <th>Precio Compra</th>
        <th>Precio Venta</th>
        <th>Stock</th>
        <th>Acciones</th>
    </tr>
</thead>
<tbody>
    {products.map(p => (
        <tr key={p.id}>
            <td style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{p.id}</td>
            <td><strong>{p.name}</strong></td>
            <td>${formatCurrency(p.purchase_price)}</td>
            <td>${formatCurrency(p.sale_price)}</td>
            <td>{formatInteger(p.stock)}</td>
            <td>
                <div className="flex gap-1">
                    <button className="btn btn-outline btn-sm" onClick={() => handleEdit(p)}>Editar</button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p.id)}>Eliminar</button>
                </div>
            </td>
        </tr>
    ))}
    {products.length === 0 && (
        <tr>
            <td colSpan="6" className="text-center">No hay productos registrados</td>
        </tr>
    )}
</tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}