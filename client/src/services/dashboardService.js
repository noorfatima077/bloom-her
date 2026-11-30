import api from './api';

// We send the visitor's time zone so "Today" means today where they live
export const fetchDashboard = (range) =>
  api
    .get('/dashboard', { params: { range, tzOffset: new Date().getTimezoneOffset() } })
    .then((res) => res.data);