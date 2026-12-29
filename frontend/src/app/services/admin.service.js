import { request } from './api';

const list = (url) => () => request({ url });
const act = (resource, action) => (id, reason) =>
  request({ method: 'patch', url: `/admin/${resource}/${id}/${action}`, data: { reason } });

const adminService = {
  getPendingApartments: list('/admin/apartments/pending'),
  approveApartment: act('apartments', 'approve'),
  rejectApartment: act('apartments', 'reject'),

  getPendingListings: list('/admin/listings/pending'),
  approveListing: act('listings', 'approve'),
  rejectListing: act('listings', 'reject'),

  getPendingStudents: list('/admin/users/pending/students'),
  getPendingOwners: list('/admin/users/pending/owners'),
  approveUser: act('users', 'approve'),
  rejectUser: act('users', 'reject'),

  getAnalyticsSummary: list('/admin/analytics/summary'),
};

export default adminService;
