export const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export const date = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const capitalize = (s = '') => s.charAt(0).toUpperCase() + s.slice(1);

export const dashboardPath = (role) =>
  ({ worker: '/worker', employer: '/employer', admin: '/admin' }[role] || '/');
