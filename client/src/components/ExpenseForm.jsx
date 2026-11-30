import { useState } from 'react';
import { EXPENSE_CATEGORIES } from '../utils/constants';
import Alert from './alert';

const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
const label = 'block text-sm text-muted mb-1.5 ml-1';
export default function ExpenseForm({ expense, submitting, error, submitLabel, onSubmit, onCancel })  {
  const [form, setForm] = useState(
    expense
      ? {
          description: expense.description,
          category: expense.category,
          amount: String(expense.amount),
          date: expense.date.slice(0, 10),
        }
      : { description: '', category: EXPENSE_CATEGORIES[0], amount: '', date: today() }
  );

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <Alert>{error}</Alert>}

      <div>
        <label className={label}>What was it for?</label>
        <input
          name="description"
          value={form.description}
          onChange={handleChange}
          required
          maxLength={100}
          placeholder="e.g. Gift boxes and ribbon"
          className="neu-input"
        />
      </div>

      <div>
        <label className={label}>Category</label>
        <select name="category" value={form.category} onChange={handleChange} className="neu-input">
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label}>Amount (PKR)</label>
          <input
            type="number"
            name="amount"
            min="0.01"
            step="any"
            value={form.amount}
            onChange={handleChange}
            required
            className="neu-input"
          />
        </div>
        <div>
          <label className={label}>Date</label>
          <input
            type="date"
            name="date"
            max={today()}
            value={form.date}
            onChange={handleChange}
            required
            className="neu-input"
          />
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" className="btn-soft" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={submitting}>
         {submitting ? 'Saving...' : expense ? 'Save changes' : 'Add expense'}
        </button>
      </div>
    </form>
  );
}