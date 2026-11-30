import api from './api';

export const fetchOrders = (params) => api.get('/orders', { params }).then((res) => res.data);

export const createOrder = (data) => api.post('/orders', data).then((res) => res.data.order);

export const updateOrderStatus = (id, status) =>
  api.patch(`/orders/${id}/status`, { status }).then((res) => res.data.order);