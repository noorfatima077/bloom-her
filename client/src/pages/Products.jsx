import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Package } from 'lucide-react';
import {
  fetchProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../services/productService';
import getErrorMessage from '../utils/getErrorMessage';
import { PRODUCT_CATEGORIES } from '../utils/constants';
import { formatPKR } from '../utils/formatters';
import useDebounce from '../hooks/useDebounce';
import useToast from '../hooks/useToast';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Spinner from '../components/spinner';
import Alert from '../components/alert';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import ProductForm from '../components/ProductForm';

function StockBadge({ product }) {
  if (product.stock === 0) {
    return <span className="rounded-full px-2.5 py-0.5 text-xs font-medium bg-rose-100 text-rose-700">Out of stock</span>;
  }
  if (product.isLowStock) {
    return <span className="rounded-full px-2.5 py-0.5 text-xs font-medium bg-amber-100 text-amber-700">Low stock</span>;
  }
  return null;
}

export default function Products() {
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const [editing, setEditing] = useState(null); // null | 'new' | a product
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Load products whenever filters, page, or reloadKey change
  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setLoadError('');

    fetchProducts({
      search: debouncedSearch,
      category,
      lowStock: lowOnly ? 'true' : undefined,
      page,
      limit: 10,
    })
      .then((data) => {
        if (ignore) return;
        setItems(data.items);
        setPagination(data.pagination);
      })
      .catch((err) => !ignore && setLoadError(getErrorMessage(err)))
      .finally(() => !ignore && setLoading(false));

    return () => {
      ignore = true;
    };
  }, [debouncedSearch, category, lowOnly, page, reloadKey]);

  const hasFilters = Boolean(search || category || lowOnly);
  const reload = () => setReloadKey((k) => k + 1);

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setLowOnly(false);
    setPage(1);
  };

  const openForm = (product) => {
    setFormError('');
    setEditing(product);
  };

  const closeForm = () => setEditing(null);

  const handleSave = async (form) => {
    setSaving(true);
    setFormError('');
    try {
      if (editing === 'new') {
        await createProduct(form);
        toast.success('Product added');
        setPage(1);
      } else {
        await updateProduct(editing._id, form);
        toast.success('Product updated');
      }
      setEditing(null);
      reload();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteProduct(toDelete._id);
      toast.success('Product deleted');
      setToDelete(null);
      // If we deleted the last item on this page, go back one page
      if (items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Products"
        subtitle="Everything you sell, with your real profit on each item."
        action={
          <button className="btn-primary flex items-center gap-2" onClick={() => openForm('new')}>
            <Plus size={18} /> Add product
          </button>
        }
      />

      {/* Filters */}
      <div className="neu p-4 mb-6 flex flex-wrap items-center gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by product name"
            className="neu-input pl-10"
            aria-label="Search products"
          />
        </div>
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="neu-input sm:w-auto"
          aria-label="Filter by category"
        >
          <option value="">All categories</option>
          {PRODUCT_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={lowOnly}
            onChange={(e) => {
              setLowOnly(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 accent-violet-500"
          />
          Low stock only
        </label>
      </div>

      {/* Content */}
      {loading ? (
        <Spinner label="Loading your products..." />
      ) : loadError ? (
        <div className="space-y-3">
          <Alert>{loadError}</Alert>
          <button className="btn-soft" onClick={reload}>Try again</button>
        </div>
      ) : items.length === 0 ? (
        <div className="neu">
          {hasFilters ? (
            <EmptyState
              icon={Search}
              title="No products match your search"
              message="Try a different name or clear the filters."
              action={<button className="btn-soft" onClick={clearFilters}>Clear filters</button>}
            />
          ) : (
            <EmptyState
              icon={Package}
              title="No products yet"
              message="Add your first product to start tracking stock and profit."
              action={
                <button className="btn-primary" onClick={() => openForm('new')}>
                  Add your first product
                </button>
              }
            />
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2">
            {items.map((product) => (
              <div key={product._id} className="neu p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold truncate">{product.name}</h3>
                    <p className="text-xs text-muted mt-0.5">{product.category}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      className="btn-soft px-2.5 py-2"
                      onClick={() => openForm(product)}
                      aria-label={`Edit ${product.name}`}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      className="btn-soft px-2.5 py-2 text-rose-500"
                      onClick={() => setToDelete(product)}
                      aria-label={`Delete ${product.name}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 mt-5 text-sm">
                  <div>
                    <p className="text-xs text-muted">Sells for</p>
                    <p className="font-medium">{formatPKR(product.sellingPrice)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted">Costs</p>
                    <p className="font-medium">{formatPKR(product.costPrice)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted">Profit each</p>
                    <p className={`font-medium ${product.profitPerUnit < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {formatPKR(product.profitPerUnit)}
                    </p>
                    <p className="text-xs text-muted">{product.marginPercent}% margin</p>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-5 text-sm">
                  <p>
                    In stock: <span className="font-medium">{product.stock}</span>
                  </p>
                  <StockBadge product={product} />
                </div>
              </div>
            ))}
          </div>

          <Pagination pagination={pagination} noun="products" onPageChange={setPage} />
        </>
      )}

      {/* Add / edit pop-up */}
      {editing && (
        <Modal title={editing === 'new' ? 'Add a product' : 'Edit product'} onClose={closeForm}>
          <ProductForm
            product={editing === 'new' ? null : editing}
            submitting={saving}
            error={formError}
            onSubmit={handleSave}
            onCancel={closeForm}
          />
        </Modal>
      )}

      {/* Delete confirmation */}
      {toDelete && (
        <ConfirmDialog
          title="Delete this product?"
          message={`"${toDelete.name}" will be removed permanently. This cannot be undone.`}
          busy={deleting}
          onConfirm={handleDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}