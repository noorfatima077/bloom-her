import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Info, Sparkles } from 'lucide-react';
import { parseTransaction } from '../services/aiService';
import { createOrder } from '../services/orderService';
import { createExpense } from '../services/expenseService';
import getErrorMessage from '../utils/getErrorMessage';
import useToast from '../hooks/useToast';
import PageHeader from '../components/PageHeader';
import Alert from '../components/alert';
import OrderForm from '../components/OrderForm';
import ExpenseForm from '../components/ExpenseForm';

const EXAMPLES = [
  'Sold 3 dresses for 4500 today',
  'Aaj 2 scarves 1800 mein sell kiye',
  'Spent 500 on packaging',
  'Aaj delivery par 300 rupees kharch kiye',
];

export default function AiTransactions() {
  const toast = useToast();

  const [text, setText] = useState('');
  const [understanding, setUnderstanding] = useState(false);
  const [error, setError] = useState('');
  const [unavailable, setUnavailable] = useState(false);

  const [result, setResult] = useState(null); // { type, draft, warnings, message }
  const [resultKey, setResultKey] = useState(0);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(null); // 'sale' | 'expense'

  const reset = () => {
    setText('');
    setResult(null);
    setSaved(null);
    setError('');
    setSaveError('');
    setUnavailable(false);
  };

  const handleUnderstand = async (e) => {
    e.preventDefault();
    setError('');
    setUnavailable(false);
    setResult(null);
    setSaved(null);
    setSaveError('');
    setUnderstanding(true);
    try {
      const data = await parseTransaction(text.trim());
      setResult(data);
      setResultKey((k) => k + 1);
    } catch (err) {
      setError(getErrorMessage(err));
      setUnavailable(err.response?.status === 503 || !err.response);
    } finally {
      setUnderstanding(false);
    }
  };

  const handleSaveOrder = async (data) => {
    setSaving(true);
    setSaveError('');
    try {
      await createOrder(data);
      toast.success('Order saved');
      setSaved('sale');
      setResult(null);
    } catch (err) {
      setSaveError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveExpense = async (data) => {
    setSaving(true);
    setSaveError('');
    try {
      await createExpense(data);
      toast.success('Expense saved');
      setSaved('expense');
      setResult(null);
    } catch (err) {
      setSaveError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const reviewing = result && (result.type === 'sale' || result.type === 'expense');

  return (
    <>
      <PageHeader
        title="AI Transactions"
        subtitle="Type what happened in your own words. I will fill in the form, and you confirm."
      />

      {/* Step 1: type */}
      <form onSubmit={handleUnderstand} className="neu p-5 space-y-4">
        <label htmlFor="ai-text" className="block text-sm text-muted ml-1">
          What happened? (English or Roman Urdu)
        </label>
        <textarea
          id="ai-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          maxLength={500}
          required
          placeholder='For example: "Sold 3 dresses for 4500 today"'
          className="neu-input resize-none"
        />

        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => setText(example)}
              className="btn-soft text-xs px-3 py-1.5"
            >
              {example}
            </button>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="btn-primary flex items-center gap-2"
            disabled={understanding || text.trim().length < 3}
          >
            <Sparkles size={16} />
            {understanding ? 'Understanding...' : 'Understand'}
          </button>
        </div>
      </form>

      {/* AI problem: still let the user work */}
      {error && (
        <div className="mt-6 space-y-3">
          <Alert>{error}</Alert>
          {unavailable && (
            <div className="flex flex-wrap gap-3">
              <Link to="/orders" className="btn-soft inline-block">Add an order manually</Link>
              <Link to="/expenses" className="btn-soft inline-block">Add an expense manually</Link>
            </div>
          )}
        </div>
      )}

      {/* Could not tell what it is */}
      {result?.type === 'unknown' && (
        <div className="neu-inset mt-6 px-5 py-4 flex gap-3 text-sm">
          <Info size={18} className="text-violet-600 shrink-0 mt-0.5" />
          <p>{result.message}</p>
        </div>
      )}

      {/* Step 2: review and confirm */}
      {reviewing && (
        <div className="neu p-5 mt-6 space-y-4">
          <div className="flex items-center gap-3">
            <h3 className="font-semibold">Here is what I understood</h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                result.type === 'sale' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
              }`}
            >
              {result.type === 'sale' ? 'Sale' : 'Expense'}
            </span>
          </div>

          <div className="neu-inset px-4 py-3 text-sm flex gap-3">
            <Info size={18} className="text-violet-600 shrink-0 mt-0.5" />
            <p>Nothing is saved yet. Check the details, fix anything that is wrong, then confirm.</p>
          </div>

          {result.warnings?.length > 0 && (
            <div className="rounded-xl bg-amber-50 text-amber-800 px-4 py-3 text-sm">
              <p className="font-medium">Please check</p>
              <ul className="list-disc pl-5 mt-1 space-y-0.5">
                {result.warnings.map((warning, index) => (
                  <li key={index}>{warning}</li>
                ))}
              </ul>
            </div>
          )}

          {result.type === 'sale' ? (
            <OrderForm
              key={resultKey}
              initial={result.draft}
              submitLabel="Confirm and save order"
              submitting={saving}
              error={saveError}
              onSubmit={handleSaveOrder}
              onCancel={reset}
            />
          ) : (
            <ExpenseForm
              key={resultKey}
              expense={result.draft}
              submitLabel="Confirm and save expense"
              submitting={saving}
              error={saveError}
              onSubmit={handleSaveExpense}
              onCancel={reset}
            />
          )}
        </div>
      )}

      {/* Step 3: saved */}
      {saved && (
        <div className="neu p-8 mt-6 text-center">
          <div className="neu-icon mx-auto mb-4" style={{ color: '#10b981' }}>
            <CheckCircle2 size={22} />
          </div>
          <h3 className="font-semibold">{saved === 'sale' ? 'Order saved' : 'Expense saved'}</h3>
          <p className="text-sm text-muted mt-1">It is now part of your dashboard numbers.</p>
          <div className="flex flex-wrap justify-center gap-3 mt-5">
            <button className="btn-primary" onClick={reset}>Add another</button>
            <Link to={saved === 'sale' ? '/orders' : '/expenses'} className="btn-soft inline-block">
              {saved === 'sale' ? 'View orders' : 'View expenses'}
            </Link>
          </div>
        </div>
      )}
    </>
  );
}