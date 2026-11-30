import { useEffect, useState } from 'react';
import { Plus, Search, ShoppingBag } from 'lucide-react';
import { fetchOrders, createOrder, updateOrderStatus } from '../services/orderService';
import getErrorMessage from '../utils/getErrorMessage';
import { formatPKR, formatDate } from '../utils/formatters';
import useDebounce from '../hooks/useDebounce';
import useToast from '../hooks/useToast';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import Spinner from '../components/spinner';
import Alert from '../components/alert';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import OrderForm from '../components/OrderForm';

const STATUS_STYLES = {
  Pending: 'bg-amber-100 text-amber-700',
  Completed: 'bg-emerald-100 text-emerald-700',
  Cancelled: 'bg-slate-200 text-slate-600',
};

function StatusBadge({ status }) {
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[status]}`}>
      {status}
    </span>
  );
}

export default function Orders() {
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [action, setAction] = useState(null); // { order, status }
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setLoadError('');

    fetchOrders({ search: debouncedSearch, status: statusFilter, page, limit: 10 })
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
  }, [debouncedSearch, statusFilter, page, reloadKey]);

  const hasFilters = Boolean(search || statusFilter);
  const reload = () => setReloadKey((k) => k + 1);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setPage(1);
  };

  const openForm = () => {
    setFormError('');
    setShowForm(true);
  };

  const handleSave = async (data) => {
    setSaving(true);
    setFormError('');
    try {
      await createOrder(data);
      toast.success('Order saved');
      setShowForm(false);
      setPage(1);
      reload();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async () => {
    setUpdating(true);
    try {
      await updateOrderStatus(action.order._id, action.status);
      toast.success(action.status === 'Completed' ? 'Order completed and stock updated' : 'Order cancelled');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUpdating(false);
      setAction(null);
      reload();
    }
  };

  return (
    <>
      <PageHeader
        title="Orders"
        subtitle="Record your sales. Completed orders reduce your stock automatically."
        action={
          <button className="btn-primary flex items-center gap-2" onClick={openForm}>
            <Plus size={18} /> New order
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
            placeholder="Search by customer name"
            className="neu-input pl-10"
            aria-label="Search orders"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="neu-input sm:w-auto"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option value="Pending">Pending</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {/* Content */}
      {loading ? (
        <Spinner label="Loading your orders..." />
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
              title="No orders match your search"
              message="Try a different name or clear the filters."
              action={<button className="btn-soft" onClick={clearFilters}>Clear filters</button>}
            />
          ) : (
            <EmptyState
              icon={ShoppingBag}
              title="No orders yet"
              message="Record your first sale and your stock and profit will update automatically."
              action={<button className="btn-primary" onClick={openForm}>Record your first order</button>}
            />
          )}
        </div>
      ) : (
        <>
          <div className="space-y-5">
            {items.map((order) => (
              <div key={order._id} className="neu p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <h3 className="font-semibold truncate">{order.customerName}</h3>
                      <StatusBadge status={order.status} />
                    </div>
                    <p className="text-xs text-muted mt-0.5">{formatDate(order.orderDate)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatPKR(order.total)}</p>
                    <p className={`text-xs ${order.profit < 0 ? 'text-rose-600' : 'text-muted'}`}>
                      Profit {formatPKR(order.profit)}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-muted mt-3">
                  {order.items.map((i) => `${i.quantity} × ${i.name}`).join(', ')}
                </p>

                {order.status === 'Pending' && (
                  <div className="flex flex-wrap justify-end gap-3 mt-4">
                    <button
                      className="btn-soft text-rose-500"
                      onClick={() => setAction({ order, status: 'Cancelled' })}
                    >
                      Cancel order
                    </button>
                    <button
                      className="btn-primary"
                      onClick={() => setAction({ order, status: 'Completed' })}
                    >
                      Mark completed
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <Pagination pagination={pagination} noun="orders" onPageChange={setPage} />
        </>
      )}

      {/* New order pop-up */}
      {showForm && (
        <Modal title="New order" onClose={() => setShowForm(false)}>
          <OrderForm
            submitting={saving}
            error={formError}
            onSubmit={handleSave}
            onCancel={() => setShowForm(false)}
          />
        </Modal>
      )}

      {/* Confirm status change */}
      {action && action.status === 'Completed' && (
        <ConfirmDialog
          title="Mark this order as completed?"
          message="Your stock will be reduced by the quantities in this order and the sale will count towards your revenue. This cannot be undone."
          confirmLabel="Mark completed"
          busyLabel="Saving..."
          danger={false}
          busy={updating}
          onConfirm={handleStatusChange}
          onCancel={() => setAction(null)}
        />
      )}
      {action && action.status === 'Cancelled' && (
        <ConfirmDialog
          title="Cancel this order?"
          message="The order will not count towards your revenue and your stock will not change. This cannot be undone."
          confirmLabel="Cancel order"
          busyLabel="Cancelling..."
          cancelLabel="Keep order"
          busy={updating}
          onConfirm={handleStatusChange}
          onCancel={() => setAction(null)}
        />
      )}
    </>
  );
}