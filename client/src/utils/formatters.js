export const formatPKR = (value) =>
  `PKR ${Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

export const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });