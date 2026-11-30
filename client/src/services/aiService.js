import api from './api';

const localToday = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time

export const parseTransaction = (text) =>
  api.post('/ai/parse', { text, today: localToday() }).then((res) => res.data);