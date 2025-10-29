import API from '@/configs/API';
import { axiosGet, axiosPost, axiosPut, axiosDelete } from '@/utils/apis/axios';

// Helper to attach headers with X-Branch and optional Authorization already handled globally
function withBranchHeaders(options = {}, branch) {
  const headers = {
    ...(options.headers || {}),
    ...(branch ? { 'X-Branch': branch } : {}),
  };
  return { ...(options || {}), headers };
}

// Employees (NhanVien)
export const qlvtEmployees = {
  list: (branch) => {
    const url = branch ? `${API.QLVT.NHAN_VIEN}?macn=${encodeURIComponent(branch)}` : API.QLVT.NHAN_VIEN;
    return axiosGet(url, withBranchHeaders({}, branch));
  },
  create: (payload, branch) => axiosPost(API.QLVT.NHAN_VIEN, { ...payload, MACN: branch }, withBranchHeaders({
    headers: { 'Content-Type': 'application/json' },
  }, branch)),
  update: (id, payload, branch) => axiosPut(`${API.QLVT.NHAN_VIEN}${id}/`, { ...payload, MACN: branch }, withBranchHeaders({
    headers: { 'Content-Type': 'application/json' },
  }, branch)),
  remove: (id, branch) => axiosDelete(`${API.QLVT.NHAN_VIEN}${id}/`, withBranchHeaders({}, branch)),
};

// Materials (VatTu)
export const qlvtMaterials = {
  list: () => axiosGet(API.QLVT.VAT_TU),
  create: (payload) => axiosPost(API.QLVT.VAT_TU, payload, { headers: { 'Content-Type': 'application/json' } }),
  update: (id, payload) => axiosPut(`${API.QLVT.VAT_TU}${id}/`, payload, { headers: { 'Content-Type': 'application/json' } }),
  remove: (id) => axiosDelete(`${API.QLVT.VAT_TU}${id}/`),
};

// Warehouses (Kho)
export const qlvtWarehouses = {
  list: (branch) => {
    const url = branch ? `${API.QLVT.KHO}?macn=${encodeURIComponent(branch)}` : API.QLVT.KHO;
    return axiosGet(url, withBranchHeaders({}, branch));
  },
  create: (payload, branch) => axiosPost(API.QLVT.KHO, { ...payload, MACN: branch }, withBranchHeaders({ headers: { 'Content-Type': 'application/json' } }, branch)),
  update: (id, payload, branch) => axiosPut(`${API.QLVT.KHO}${id}/`, { ...payload, MACN: branch }, withBranchHeaders({ headers: { 'Content-Type': 'application/json' } }, branch)),
  remove: (id, branch) => axiosDelete(`${API.QLVT.KHO}${id}/`, withBranchHeaders({}, branch)),
};

// Orders (DatHang)
export const qlvtOrders = {
  list: (branch) => axiosGet(API.QLVT.DAT_HANG, withBranchHeaders({}, branch)),
  details: (id, branch) => axiosGet(API.QLVT.DAT_HANG_DETAILS(id), withBranchHeaders({}, branch)),
  create: (payload, branch) => axiosPost(API.QLVT.DAT_HANG, payload, withBranchHeaders({ headers: { 'Content-Type': 'application/json' } }, branch)),
  update: (id, payload, branch) => axiosPut(`${API.QLVT.DAT_HANG}${id}/`, payload, withBranchHeaders({ headers: { 'Content-Type': 'application/json' } }, branch)),
  remove: (id, branch) => axiosDelete(`${API.QLVT.DAT_HANG}${id}/`, withBranchHeaders({}, branch)),
};

// Receipts In (PhieuNhap)
export const qlvtReceiptsIn = {
  list: (branch) => axiosGet(API.QLVT.PHIEU_NHAP, withBranchHeaders({}, branch)),
  details: (id, branch) => axiosGet(API.QLVT.PHIEU_NHAP_DETAILS(id), withBranchHeaders({}, branch)),
  create: (payload, branch) => axiosPost(API.QLVT.PHIEU_NHAP, payload, withBranchHeaders({ headers: { 'Content-Type': 'application/json' } }, branch)),
  update: (id, payload, branch) => axiosPut(`${API.QLVT.PHIEU_NHAP}${id}/`, payload, withBranchHeaders({ headers: { 'Content-Type': 'application/json' } }, branch)),
  remove: (id, branch) => axiosDelete(`${API.QLVT.PHIEU_NHAP}${id}/`, withBranchHeaders({}, branch)),
};

// Receipts Out (PhieuXuat)
export const qlvtReceiptsOut = {
  list: (branch) => axiosGet(API.QLVT.PHIEU_XUAT, withBranchHeaders({}, branch)),
  details: (id, branch) => axiosGet(API.QLVT.PHIEU_XUAT_DETAILS(id), withBranchHeaders({}, branch)),
  create: (payload, branch) => axiosPost(API.QLVT.PHIEU_XUAT, payload, withBranchHeaders({ headers: { 'Content-Type': 'application/json' } }, branch)),
  update: (id, payload, branch) => axiosPut(`${API.QLVT.PHIEU_XUAT}${id}/`, payload, withBranchHeaders({ headers: { 'Content-Type': 'application/json' } }, branch)),
  remove: (id, branch) => axiosDelete(`${API.QLVT.PHIEU_XUAT}${id}/`, withBranchHeaders({}, branch)),
};

// Branch/Health
export const qlvtHealth = {
  status: () => axiosGet(API.QLVT.HEALTH_STATUS),
  setBranch: (branch) => axiosPost(API.QLVT.SET_BRANCH, { branch }, { headers: { 'Content-Type': 'application/json' } }),
};
