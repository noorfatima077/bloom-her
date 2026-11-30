import { useState } from 'react';
import { PRODUCT_CATEGORIES } from '../utils/constants';
import { formatPKR } from '../utils/formatters';
import Alert from './alert';

const emptyForm = {
  name: '',
  category: PRODUCT_CATEGORIES[0],
  costPrice: '',
  sellingPrice: '',
  stock: '0',
  minStockLevel: '5',
};

const label = 'block text-sm text-muted mb-1.5 ml-1';
const hint = 'text-xs text-muted mt-1 ml-1';

export default function ProductForm({ product, submitting, error, onSubmit, onCancel }) {
  const [form, setForm] = useState(
    product
      ? {
          name: product.name,
          category: product.category,
          costPrice: String(product.costPrice),
          sellingPrice: String(product.sellingPrice),
          stock: String(product.stock),
          minStockLevel: String(product.minStockLevel),
        }
      : emptyForm
  );

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(form);
  };

  // Live preview (the saved values are calculated again by the server)
  const cost = Number(form.costPrice);
  const price = Number(form.sellingPrice);
  const showPreview = form.costPrice !== '' && form.sellingPrice !== '' && price > 0;
  const profit = price - cost;
  const margin = price > 0 ? (profit / price) * 100 : 0;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <Alert>{error}</Alert>}

      <div>
        <label className={label}>Product name</label>
        <input
          name="name"
          value={form.name}
          onChange={handleChange}
          required
          maxLength={100}
          placeholder="e.g. Embroidered lawn suit"
          className="neu-input"
        />
      </div>

      <div>
        <label className={label}>Category</label>
        <select name="category" value={form.category} onChange={handleChange} className="neu-input">
          {PRODUCT_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label}>Cost price (PKR)</label>
          <input type="number" name="costPrice" min="0" step="any" value={form.costPrice} onChange={handleChange} required className="neu-input" />
          <p className={hint}>What it costs you to make or buy one</p>
        </div>
        <div>
          <label className={label}>Selling price (PKR)</label>
          <input type="number" name="sellingPrice" min="0" step="any" value={form.sellingPrice} onChange={handleChange} required className="neu-input" />
          <p className={hint}>What your customer pays</p>
        </div>
        <div>
          <label className={label}>Stock in hand</label>
          <input type="number" name="stock" min="0" step="1" value={form.stock} onChange={handleChange} required className="neu-input" />
          <p className={hint}>How many you have right now</p>
        </div>
        <div>
          <label className={label}>Minimum stock</label>
          <input type="number" name="minStockLevel" min="0" step="1" value={form.minStockLevel} onChange={handleChange} required className="neu-input" />
          <p className={hint}>We warn you when stock falls to this number</p>
        </div>
      </div>

      {showPreview && (
        <div className="neu-inset px-4 py-3 text-sm">
          <p className={profit < 0 ? 'text-rose-600 font-medium' : 'font-medium'}>
            Profit per unit: {formatPKR(profit)} ({margin.toFixed(1)}% margin)
          </p>
          {profit < 0 && (
            <p className="text-xs text-rose-600 mt-1">You would lose money on every sale at this price.</p>
          )}
        </div>
      )}

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" className="btn-soft" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : product ? 'Save changes' : 'Add product'}
        </button>
      </div>
    </form>
  );
}