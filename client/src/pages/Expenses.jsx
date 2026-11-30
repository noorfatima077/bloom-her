import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Wallet } from 'lucide-react';
import {
  fetchExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
} from '../services/expenseService';
import getErrorMessage from '../utils/getErrorMessage';
import { EXPENSE_CATEGORIES } from '../utils/constants';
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
import ExpenseForm from '../components/ExpenseForm';

export default function Expenses() {
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [summary, setSummary] = useState({ totalAmount: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const [editing, setEditing] = useState(null); // null | 'new' | an expense
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setLoadError('');

    fetchExpenses({ search: debouncedSearch, category, page, limit: 10 })
      .then((data) => {
        if (ignore) return;
        setItems(data.items);
        setPagination(data.pagination);
        setSummary(data.summary);
      })
      .catch((err) => !ignore && setLoadError(getErrorMessage(err)))
      .finally(() => !ignore && setLoading(false));

    return () => {
      ignore = true;
    };
  }, [debouncedSearch, category, page, reloadKey]);

  const hasFilters = Boolean(search || category);
  const reload = () => setReloadKey((k) => k + 1);

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setPage(1);
  };

  const openForm = (expense) => {
    setFormError('');
    setEditing(expense);
  };

  const handleSave = async (form) => {
    setSaving(true);
    setFormError('');
    try {
      if (editing === 'new') {
        await createExpense(form);
        toast.success('Expense added');
        setPage(1);
      } else {
        await updateExpense(editing._id, form);
        toast.success('Expense updated');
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
      await deleteExpense(toDelete._id);
      toast.success('Expense deleted');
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
        title="Expenses"
        subtitle="Everything you spend on your business, in one place."
        action={
          <button className="btn-primary flex items-center gap-2" onClick={() => openForm('new')}>
            <Plus size={18} /> Add expense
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
            placeholder="Search expenses"
            className="neu-input pl-10"
            aria-label="Search expenses"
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
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <Spinner label="Loading your expenses..." />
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
              title="No expenses match your search"
              message="Try different words or clear the filters."
              action={<button className="btn-soft" onClick={clearFilters}>Clear filters</button>}
            />
          ) : (
            <EmptyState
              icon={Wallet}
              title="No expenses yet"
              message="Add what you spend on materials, packaging, delivery and more, so we can show your real profit."
              action={
                <button className="btn-primary" onClick={() => openForm('new')}>
                  Add your first expense
                </button>
              }
            />
          )}
        </div>
      ) : (
        <>
          {/* Summary */}
          <div className="neu-inset px-5 py-4 mb-6">
            <p className="text-xs text-muted">
              {hasFilters ? 'Total for your current search and filters' : 'Total spent so far'}
            </p>
            <p className="text-2xl font-semibold mt-0.5">{formatPKR(summary.totalAmount)}</p>
          </div>

          <div className="space-y-4">
            {items.map((expense) => (
              <div key={expense._id} className="neu p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="font-semibold truncate">{expense.description}</h3>
                  <p className="text-xs text-muted mt-0.5">
                    {expense.category} · {formatDate(expense.date)}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <p className="font-semibold">{formatPKR(expense.amount)}</p>
                  <button
                    className="btn-soft px-2.5 py-2"
                    onClick={() => openForm(expense)}
                    aria-label={`Edit ${expense.description}`}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="btn-soft px-2.5 py-2 text-rose-500"
                    onClick={() => setToDelete(expense)}
                    aria-label={`Delete ${expense.description}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <Pagination pagination={pagination} noun="expenses" onPageChange={setPage} />
        </>
      )}

      {/* Add / edit pop-up */}
      {editing && (
        <Modal title={editing === 'new' ? 'Add an expense' : 'Edit expense'} onClose={() => setEditing(null)}>
          <ExpenseForm
            expense={editing === 'new' ? null : editing}
            submitting={saving}
            error={formError}
            onSubmit={handleSave}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {/* Delete confirmation */}
      {toDelete && (
        <ConfirmDialog
          title="Delete this expense?"
          message={`"${toDelete.description}" (${formatPKR(toDelete.amount)}) will be removed permanently. This cannot be undone.`}
          busy={deleting}
          onConfirm={handleDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  );
}