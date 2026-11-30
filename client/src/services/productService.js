import api from './api';

export const fetchProducts = (params) =>
  api.get('/products', { params }).then((res) => res.data);

export const createProduct = (data) =>
  api.post('/products', data).then((res) => res.data.product);

export const updateProduct = (id, data) =>
  api.put(`/products/${id}`, data).then((res) => res.data.product);

export const deleteProduct = (id) =>
  api.delete(`/products/${id}`).then((res) => res.data);