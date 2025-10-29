import React, { useEffect, useMemo, useState } from 'react';
import { Box, Button, FormControl, InputLabel, MenuItem, Paper, Select, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';

export type BranchCode = 'CN1' | 'CN2';

interface ReportsProps {
  branch: BranchCode; // current active branch from Home
  canPickBranch: boolean; // CongTy/Admin can pick
}

interface EmployeeRow {
  MANV: number;
  HO: string;
  TEN: string;
  DIACHI?: string;
  NGAYSINH?: string; // ISO
  LUONG: number;
  MACN: string;
}

type ReportType = 'employees' | 'materials' | 'monthly' | 'ordersNoReceipts';

const Reports: React.FC<ReportsProps> = ({ branch, canPickBranch }) => {
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<any[]>([]);
  const [err, setErr] = useState<string>('');
  const [selectedBranch, setSelectedBranch] = useState<BranchCode>(branch);
  const [reportType, setReportType] = useState<ReportType>('employees');
  const [ioType, setIoType] = useState<'in' | 'out'>('in');
  const [monthFrom, setMonthFrom] = useState<string>(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 5);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
  });
  const [monthTo, setMonthTo] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
  });

  useEffect(() => { setSelectedBranch(branch as BranchCode); }, [branch]);

  const fetchReport = async (b: BranchCode) => {
    setLoading(true);
    setErr('');
    try {
      const base = 'http://localhost:8000/api/qlvt/reports';
      let url = '';
      if (reportType === 'employees') {
        url = canPickBranch ? `${base}/employees/?branch=${b}` : `${base}/employees/`;
      } else if (reportType === 'materials') {
        url = `${base}/materials/`;
      } else if (reportType === 'monthly') {
        // monthly import/export report
        const params = new URLSearchParams({ type: ioType, from: monthFrom, to: monthTo });
        url = `${base}/monthly-io/?${params.toString()}`;
      } else {
        // orders without receipts
        url = `${base}/orders-no-receipts/`;
      }
      const headers: Record<string, string> = { 'Accept': 'application/json' };
      try {
        const token = typeof window !== 'undefined' ? (localStorage.getItem('accessToken') || '') : '';
        if (token) headers['Authorization'] = `Bearer ${token}`;
      } catch(_) {}
      const res = await fetch(url, { method: 'GET', credentials: 'include', headers });
      if (!res.ok) {
        const text = await res.text().catch(()=> '');
        setErr(text || `HTTP ${res.status}`);
        setRows([]);
      } else {
        const data = await res.json();
        const list = Array.isArray(data?.results) ? data.results : [];
        setRows(list);
      }
    } catch (e: any) {
      setErr(e?.message || 'Lỗi tải báo cáo');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  const exportCsv = () => {
    let headers: string[] = [];
    if (reportType === 'employees') headers = ['MANV','HO','TEN','DIACHI','NGAYSINH','LUONG','MACN'];
    else if (reportType === 'materials') headers = ['MAVT','TENVT','DVT','SoLuongTon'];
    else if (reportType === 'monthly') headers = ['ThangNam','TENVT','TongSoLuong','TongTriGia'];
    else headers = ['MasoDDH','NgayLap','NhaCC','HoTenNhanVien','TenVatTu','SoLuongDat','DonGia'];

    const lines = [headers.join(',')].concat(
      rows.map((r:any) => (
        reportType === 'employees'
          ? [r.MANV, r.HO, r.TEN, r.DIACHI||'', r.NGAYSINH||'', r.LUONG, r.MACN]
          : reportType === 'materials'
            ? [r.MAVT, r.TENVT, r.DVT, r.SoLuongTon]
            : reportType === 'monthly'
              ? [`${String(r.month).padStart(2,'0')}/${r.year}`, r.TENVT || '', r.total_qty || 0, r.total_value || 0]
              : [r.MasoDDH, r.NgayLap || '', r.NhaCC || '', r.HoTenNhanVien || '', r.TenVatTu || '', r.SoLuongDat || 0, r.DonGia || 0]
      ).map((v:any) => `"${String(v).replace(/"/g,'""')}"`).join(','))
    );
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const name = reportType === 'employees'
      ? `employees_${selectedBranch}.csv`
      : reportType === 'materials'
        ? 'materials.csv'
        : reportType === 'monthly'
          ? `monthly_${ioType}_${monthFrom}_${monthTo}.csv`
          : 'orders_no_receipts.csv';
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Paper sx={{ p: 2 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h6">Báo cáo</Typography>
        <Stack direction="row" spacing={1}>
          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel>Loại báo cáo</InputLabel>
            <Select label="Loại báo cáo" value={reportType} onChange={(e)=> setReportType(e.target.value as ReportType)}>
              <MenuItem value="employees">Danh sách nhân viên</MenuItem>
              <MenuItem value="materials">Danh mục vật tư</MenuItem>
              <MenuItem value="monthly">Bảng kê nhập/xuất theo tháng</MenuItem>
              <MenuItem value="ordersNoReceipts">Đơn đặt hàng chưa có phiếu nhập</MenuItem>
            </Select>
          </FormControl>
          {reportType === 'employees' && (canPickBranch ? (
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>Chi nhánh</InputLabel>
              <Select label="Chi nhánh" value={selectedBranch} onChange={(e)=> setSelectedBranch(e.target.value as BranchCode)}>
                <MenuItem value="CN1">CN1</MenuItem>
                <MenuItem value="CN2">CN2</MenuItem>
              </Select>
            </FormControl>
          ) : (
            <Box sx={{ px: 2, py: 1, fontSize: 14 }}>Chi nhánh: <b>{branch}</b></Box>
          ))}
          {reportType === 'monthly' && (
            <>
              <FormControl size="small" sx={{ minWidth: 140 }}>
                <InputLabel>Loại</InputLabel>
                <Select label="Loại" value={ioType} onChange={(e)=> setIoType(e.target.value as 'in' | 'out')}>
                  <MenuItem value="in">Nhập</MenuItem>
                  <MenuItem value="out">Xuất</MenuItem>
                </Select>
              </FormControl>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="body2">Từ</Typography>
                <input type="month" value={monthFrom} onChange={(e)=> setMonthFrom(e.target.value)} />
                <Typography variant="body2">Đến</Typography>
                <input type="month" value={monthTo} onChange={(e)=> setMonthTo(e.target.value)} />
              </Box>
            </>
          )}
          <Button variant="contained" size="small" onClick={()=>fetchReport(selectedBranch)} disabled={loading}>Xem</Button>
          <Button variant="outlined" size="small" onClick={exportCsv} disabled={!rows.length}>Xuất CSV</Button>
        </Stack>
      </Stack>

      {err && (
        <Typography color="error" variant="body2" sx={{ mb: 1 }}>{err}</Typography>
      )}

      <TableContainer>
        <Table size="small">
          <TableHead>
            {reportType === 'employees' ? (
              <TableRow>
                <TableCell>Mã NV</TableCell>
                <TableCell>Họ</TableCell>
                <TableCell>Tên</TableCell>
                <TableCell>Địa chỉ</TableCell>
                <TableCell>Ngày sinh</TableCell>
                <TableCell align="right">Lương</TableCell>
                <TableCell>MACN</TableCell>
              </TableRow>
            ) : reportType === 'materials' ? (
              <TableRow>
                <TableCell>Mã VT</TableCell>
                <TableCell>Tên vật tư</TableCell>
                <TableCell>Đơn vị tính</TableCell>
                <TableCell align="right">Số lượng tồn</TableCell>
              </TableRow>
            ) : reportType === 'monthly' ? (
              <TableRow>
                <TableCell>Tháng/Năm</TableCell>
                <TableCell>Tên vật tư</TableCell>
                <TableCell align="right">Tổng số lượng</TableCell>
                <TableCell align="right">Tổng trị giá</TableCell>
              </TableRow>
            ) : (
              <TableRow>
                <TableCell>MSĐĐH</TableCell>
                <TableCell>Ngày lập</TableCell>
                <TableCell>Nhà cung cấp</TableCell>
                <TableCell>Họ tên nhân viên</TableCell>
                <TableCell>Tên vật tư</TableCell>
                <TableCell align="right">Số lượng đặt</TableCell>
                <TableCell align="right">Đơn giá</TableCell>
              </TableRow>
            )}
          </TableHead>
          <TableBody>
            {rows.map((r:any) => (
              reportType === 'employees' ? (
                <TableRow key={r.MANV}>
                  <TableCell>{r.MANV}</TableCell>
                  <TableCell>{r.HO}</TableCell>
                  <TableCell>{r.TEN}</TableCell>
                  <TableCell>{r.DIACHI}</TableCell>
                  <TableCell>{r.NGAYSINH}</TableCell>
                  <TableCell align="right">{r.LUONG}</TableCell>
                  <TableCell>{r.MACN}</TableCell>
                </TableRow>
              ) : reportType === 'materials' ? (
                <TableRow key={r.MAVT}>
                  <TableCell>{r.MAVT}</TableCell>
                  <TableCell>{r.TENVT}</TableCell>
                  <TableCell>{r.DVT}</TableCell>
                  <TableCell align="right">{r.SoLuongTon}</TableCell>
                </TableRow>
              ) : reportType === 'monthly' ? (
                <TableRow key={`${r.year}-${r.month}-${r.MAVT}`}>
                  <TableCell>{String(r.month).padStart(2,'0')}/{r.year}</TableCell>
                  <TableCell>{r.TENVT || ''}</TableCell>
                  <TableCell align="right">{r.total_qty}</TableCell>
                  <TableCell align="right">{r.total_value}</TableCell>
                </TableRow>
              ) : (
                <TableRow key={`${r.MasoDDH}-${r.TenVatTu}-${r.SoLuongDat}`}>
                  <TableCell>{r.MasoDDH}</TableCell>
                  <TableCell>{r.NgayLap || ''}</TableCell>
                  <TableCell>{r.NhaCC || ''}</TableCell>
                  <TableCell>{r.HoTenNhanVien || ''}</TableCell>
                  <TableCell>{r.TenVatTu || ''}</TableCell>
                  <TableCell align="right">{r.SoLuongDat}</TableCell>
                  <TableCell align="right">{r.DonGia}</TableCell>
                </TableRow>
              )
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {!rows.length && !loading && (
        <Box sx={{ py: 2, color: 'text.secondary' }}>Chưa có dữ liệu. Nhấn "Xem" để tải báo cáo.</Box>
      )}
    </Paper>
  );
};

export default Reports;
