/* api.js */
import axios from 'axios';
import { LRUCache } from 'lru-cache';   // ← use curly-brace named import

const API = axios.create({
  baseURL: 'https://billingbackend-one.vercel.app/api',
});
// const API = axios.create({
//   baseURL: 'http://localhost:5000/api',
// });

/* ------------------------------------------------------------------ */
const cache = new LRUCache({
  max: 100,                    // maximum 100 entries
  ttl: 1000 * 60 * 60 * 5,     // 5-hours lifetime
});
/* ------------------------------------------------------------------ */

/* 2. Helper that wraps axios.get with caching (skips search routes)  */
const cachedGet = async (url, config = {}) => {
  // Do NOT cache search endpoints
  if (url.includes('/search')) {
    return API.get(url, config);
  }

  const hit = cache.get(url);
  if (hit) return hit;                // cache hit ✔️

  const resp = await API.get(url, config);
  cache.set(url, resp);               // cache miss → store
  return resp;
};

/* 3. Helper that runs a mutating request & then clears the cache     */
const mutateAndClear = async (axiosCall) => {
  const resp = await axiosCall;
  cache.clear();                      // invalidate everything
  return resp;
};

/* -----------------------------  API --------------------------------
   Only GET helpers call cachedGet().
   All POST / PUT helpers go through mutateAndClear().
-------------------------------------------------------------------- */

/* Invoices */
export const fetchInvoices        = ()                => cachedGet('/invoices');
export const fetchInvoiceById     = (id)              => cachedGet(`/invoices/${id}`);
export const downloadInvoice      = (id)              => cachedGet(`/invoices/${id}/download`, { responseType: 'blob' });

export const createInvoice        = (data)            => mutateAndClear(API.post('/invoices', data));
export const updateInvoice        = (id, data)        => mutateAndClear(API.put(`/invoices/${id}`, data));

/* Products */
export const fetchProducts        = ()                => cachedGet('/products');
export const fetchProductById     = (id)              => cachedGet(`/products/${id}`);          // ← new (optional)
export const createProduct        = (data)            => mutateAndClear(API.post('/products', data));
export const updateProduct        = (id, data)        => mutateAndClear(API.put(`/products/${id}`, data));   // ← new

/* Customers */
export const fetchCustomers       = ()                => cachedGet('/customers');
export const fetchCustomerById    = (id)              => cachedGet(`/customers/${id}`);         // ← new (optional)
export const createCustomer       = (data)            => mutateAndClear(API.post('/customers', data));
export const updateCustomer       = (id, data)        => mutateAndClear(API.put(`/customers/${id}`, data));  // ← new

/* Taxes */
export const fetchTaxes           = ()                => cachedGet('/taxes');
export const createTax            = (data)            => mutateAndClear(API.post('/taxes', data));

/* Settings */
export const fetchSettings        = ()                => cachedGet('/settings');
export const updateSettings       = (data)            => mutateAndClear(API.post('/settings', data));

/* Reports & dashboard */
export const fetchSalesBook       = ()                => cachedGet('/reports/sales-book');
export const fetchDashboardStats  = ()                => cachedGet('/dashboard/stats');

/* Search endpoints – explicitly uncached */
export const searchCustomers      = (q)               => API.get(`/customers/search`, { params: { q } });
export const searchProducts       = (q)               => API.get(`/products/search`,  { params: { q } });


/* --- Quotations --- */
export const fetchQuotations = () => cachedGet('/quotation');
export const fetchQuotationById = (id) => cachedGet(`/quotation/${id}`);
export const createQuotation = (data) => mutateAndClear(API.post('/quotation', data));
export const updateQuotation = (id, data) => mutateAndClear(API.put(`/quotation/${id}`, data));

/* --- Estimated Invoices --- */
export const fetchEstimatedInvoices = () => cachedGet('/estimated-invoices');
export const fetchEstimatedInvoiceById = (id) => cachedGet(`/estimated-invoices/${id}`);
export const createEstimatedInvoice = (data) => mutateAndClear(API.post('/estimated-invoices', data));
export const updateEstimatedInvoice = (id, data) => mutateAndClear(API.put(`/estimated-invoices/${id}`, data));
export const deleteEstimatedInvoice = (id) => mutateAndClear(API.delete(`/estimated-invoices/${id}`));

/* ------------------------------------------------------------------ */
/* Usage remains identical in the rest of your app                    */
/* ------------------------------------------------------------------ */
