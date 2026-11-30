import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import { fetchProducts } from '../services/productService';
import getErrorMessage from '../utils/getErrorMessage';
import { formatPKR } from '../utils/formatters';
import Alert from './alert';
import Spinner from './spinner';

const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
const emptyLine = { productId: '', quantity: '1', unitPrice: '', priceFromList: true };
const label = 'block text-sm text-muted mb-1.5 ml-1';

const toLine = (item) => ({
  productId: item.productId || '',
  quantity: item.quantity === '' || item.quantity == null ? '' : String(item.quantity),
  unitPrice: item.unitPrice === '' || item.unitPrice == null ? '' : String(item.unitPrice),
  priceFromList: false, // a price that came from the AI or the user is kept
});

export default function OrderForm({ initial, submitLabel, submitting, error, onSubmit, onCancel }) {
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [customerName, setCustomerName] = useState(initial?.customerName || '');
  const [orderDate, setOrderDate] = useState(initial?.orderDate || today());
  const [status, setStatus] = useState(initial?.status || 'Completed');
  const [lines, setLines] = useState(
    initial?.items?.length ? initial.items.map(toLine) : [{ ...emptyLine }]
  );

  useEffect(() => {
    fetchProducts({ limit: 50 })
      .then((data) => setProducts(data.items))
      .catch((err) => setLoadError(getErrorMessage(err)))
      .finally(() => setLoadingProducts(false));
  }, []);

  const findProduct = (id) => products.find((p) => p._id === id);

  const updateLine = (index, changes) =>
    setLines(lines.map((line, i) => (i === index ? { ...line, ...changes } : line)));

  const chooseProduct = (index, productId) => {
    const product = findProduct(productId);
    const line = lines[index];
    // Keep a price the AI or the user typed. Replace only prices that came from the product list.
    const keepPrice = line.unitPrice !== '' && !line.priceFromList;
    updateLine(index, {
      productId,
      unitPrice: keepPrice ? line.unitPrice : product ? String(product.sellingPrice) : '',
      priceFromList: !keepPrice,
    });
  };

  const addLine = () => setLines([...lines, { ...emptyLine }]);
  const removeLine = (index) => setLines(lines.filter((_, i) => i !== index));

  const stockProblem = (line) => {
    const product = findProduct(line.productId);
    if (product && Number(line.quantity) > product.stock) return `Only ${product.stock} in stock`;
    return '';
  };

  const total = lines.reduce(
    (sum, l) => sum + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0),
    0
  );
  const cost = lines.reduce((sum, l) => {
    const product = findProduct(l.productId);
    return sum + (Number(l.quantity) || 0) * (product ? product.costPrice : 0);
  }, 0);
  const profit = total - cost;

  const hasProblem = lines.some((l) => stockProblem(l));

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      customerName,
      orderDate,
      status,
      items: lines.map((l) => ({
        productId: l.productId,
        quantity: Number(l.quantity),
        unitPrice: l.unitPrice === '' ? undefined : Number(l.unitPrice),
      })),
    });
  };

  if (loadingProducts) return <Spinner label="Loading your products..." />;
  if (loadError) return <Alert>{loadError}</Alert>;

  if (products.length === 0) {
    return (
      <div className="text-center py-6">
        <p className="text-sm text-muted">You need at least one product before you can record an order.</p>
        <Link to="/products" className="btn-primary inline-block mt-4">
          Add a product
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <Alert>{error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label}>Customer name (optional)</label>
          <input
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            maxLength={100}
            placeholder="Leave empty for a walk-in customer"
            className="neu-input"
          />
        </div>
        <div>
          <label className={label}>Order date</label>
          <input
            type="date"
            value={orderDate}
            max={today()}
            onChange={(e) => setOrderDate(e.target.value)}
            required
            className="neu-input"
          />
        </div>
      </div>

      <div>
        <label className={label}>Status</label>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="neu-input">
          <option value="Completed">Completed: the sale is done, reduce my stock now</option>
          <option value="Pending">Pending: not finished yet, keep my stock unchanged</option>
        </select>
      </div>

      <div className="space-y-3">
        <p className={label}>Products sold</p>
        {lines.map((line, index) => {
          const problem = stockProblem(line);
          return (
            <div key={index} className="neu-inset p-3 space-y-2">
              <div className="grid gap-3 sm:grid-cols-[1fr_5.5rem_7.5rem_auto] items-center">
                <select
                  value={line.productId}
                  onChange={(e) => chooseProduct(index, e.target.value)}
                  required
                  className="neu-input"
                  aria-label="Product"
                >
                  <option value="">Choose a product</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id} disabled={p.stock === 0}>
                      {p.name} ({p.stock} in stock)
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={line.quantity}
                  onChange={(e) => updateLine(index, { quantity: e.target.value })}
                  required
                  className="neu-input"
                  aria-label="Quantity"
                  placeholder="Qty"
                />
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={line.unitPrice}
                  onChange={(e) => updateLine(index, { unitPrice: e.target.value, priceFromList: false })}
                  required
                  className="neu-input"
                  aria-label="Price per item"
                  placeholder="Price"
                />
                {lines.length > 1 ? (
                  <button
                    type="button"
                    className="btn-soft px-2.5 py-2 text-rose-500"
                    onClick={() => removeLine(index)}
                    aria-label="Remove this row"
                  >
                    <Trash2 size={16} />
                  </button>
                ) : (
                  <span className="hidden sm:block w-10" />
                )}
              </div>
              {problem && <p className="text-xs text-rose-600 ml-1">{problem}</p>}
            </div>
          );
        })}

        <button type="button" className="btn-soft flex items-center gap-2 text-sm" onClick={addLine}>
          <Plus size={16} /> Add another product
        </button>
        <p className="text-xs text-muted ml-1">
          The price is filled in for you. Change it if you gave a discount.
        </p>
      </div>

      <div className="neu-inset px-4 py-3 text-sm">
        <p className="font-semibold">Total: {formatPKR(total)}</p>
        <p className={profit < 0 ? 'text-rose-600' : 'text-muted'}>
          Estimated profit: {formatPKR(profit)}
        </p>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" className="btn-soft" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={submitting || hasProblem}>
          {submitting ? 'Saving...' : submitLabel || 'Save order'}
        </button>
      </div>
    </form>
  );
}