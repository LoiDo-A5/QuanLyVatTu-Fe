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

type ReportType = 'employees' | 'materials' | 'monthly' | 'ordersNoReceipts' | 'employeeActivity' | 'summaryIO';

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
  useEffect(() => {
    // Clear previous data when switching report type to avoid undefined fields rendering
    setRows([]);
    setErr('');
  }, [reportType]);
  // Totals for summaryIO
  const [summaryTotals, setSummaryTotals] = useState<{ from?: string; to?: string; total_import?: number; total_export?: number } | null>(null);

  // Employee list for employee activity report
  const [employees, setEmployees] = useState<Array<{ MANV:number; HO:string; TEN:string }>>([]);
  const [selectedEmp, setSelectedEmp] = useState<number|''>('');
  const [dateFrom, setDateFrom] = useState<string>('2025-01-01');
  const [dateTo, setDateTo] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  });
  useEffect(() => {
    if (reportType !== 'employeeActivity') return;
    (async () => {
      try {
        const url = 'http://localhost:8000/api/qlvt/nhanvien/';
        const headers: Record<string,string> = { 'Accept':'application/json' };
        try { const token = localStorage.getItem('accessToken')||''; if (token) headers['Authorization'] = `Bearer ${token}`; } catch(_){ }
        const res = await fetch(url, { method:'GET', credentials:'include', headers });
        if (!res.ok) return;
        const list = await res.json();
        if (Array.isArray(list)) setEmployees(list);
      } catch(_){ }
    })();
  }, [reportType]);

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
      } else if (reportType === 'employeeActivity') {
        if (!selectedEmp) {
          setErr('Vui lòng chọn nhân viên');
          setRows([]);
          setLoading(false);
          return;
        }
        const params = new URLSearchParams({ manv: String(selectedEmp), from: dateFrom, to: dateTo });
        url = `${base}/employee-activity/?${params.toString()}`;
      } else if (reportType === 'summaryIO') {
        const params = new URLSearchParams({ from: dateFrom, to: dateTo });
        url = `${base}/summary-io/?${params.toString()}`;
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
        if (reportType === 'employeeActivity') {
          setRows([data]);
        } else if (reportType === 'summaryIO') {
          // API returns results array and totals
          setRows(Array.isArray(data?.results) ? data.results : []);
          setSummaryTotals({ from: data?.from, to: data?.to, total_import: data?.total_import, total_export: data?.total_export });
        } else {
          const list = Array.isArray(data?.results) ? data.results : [];
          setRows(list);
        }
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
    else if (reportType === 'ordersNoReceipts') headers = ['MasoDDH','NgayLap','NhaCC','HoTenNhanVien','TenVatTu','SoLuongDat','DonGia'];
    else if (reportType === 'summaryIO') headers = ['Ngay','Nhap','TyLeNhap(%)','Xuat','TyLeXuat(%)'];
    else headers = ['Ngay','SoPhieu','LoaiPhieu','KhachHang','TenVatTu','SoLuong','DonGia','TriGia'];

    const lines = [headers.join(',')].concat(
      rows.map((r:any) => (
        reportType === 'employees'
          ? [r.MANV, r.HO, r.TEN, r.DIACHI||'', r.NGAYSINH||'', r.LUONG, r.MACN]
          : reportType === 'materials'
            ? [r.MAVT, r.TENVT, r.DVT, r.SoLuongTon]
            : reportType === 'monthly'
              ? [
                  (typeof r.month === 'number' && typeof r.year === 'number') ? `${String(r.month).padStart(2,'0')}/${r.year}` : '',
                  r.TENVT || '', r.total_qty || 0, r.total_value || 0
                ]
              : reportType === 'ordersNoReceipts'
                ? [r.MasoDDH, r.NgayLap || '', r.NhaCC || '', r.HoTenNhanVien || '', r.TenVatTu || '', r.SoLuongDat || 0, r.DonGia || 0]
                : reportType === 'summaryIO'
                  ? [r.date || '', r.import_amount || 0, (r.import_percent ?? 0).toFixed(2), r.export_amount || 0, (r.export_percent ?? 0).toFixed(2)]
                : (
                    // employee activity: flatten sections
                    (() => {
                      const lines: string[][] = [];
                      const payload = r; // single object with sections
                      const secs = Array.isArray(payload?.sections) ? payload.sections : [];
                      secs.forEach((s:any) => {
                        const thang = `${String(s.month).padStart(2,'0')}/${s.year}`;
                        const items = Array.isArray(s.items) ? s.items : [];
                        items.forEach((it:any) => {
                          lines.push([
                            it.date || '', it.so_phieu || '', it.loai || '', it.khachhang || '', it.tenvt || '', String(it.soluong||0), String(it.dongia||0), String(it.trigia||0)
                          ]);
                        });
                      });
                      // return only first row; rest will be appended by joining below
                      return lines[0] || [];
                    })()
                  )
      ).map((v:any) => `"${String(v).replace(/"/g,'""')}"`).join(','))
    );
    // For employee activity, append remaining rows
    if (reportType === 'employeeActivity' && rows.length) {
      const payload = rows[0] as any;
      const secs = Array.isArray(payload?.sections) ? payload.sections : [];
      const extraLines: string[] = [];
      secs.forEach((s:any) => {
        const items = Array.isArray(s.items) ? s.items : [];
        items.slice(1).forEach((it:any) => {
          const arr = [it.date||'', it.so_phieu||'', it.loai||'', it.khachhang||'', it.tenvt||'', String(it.soluong||0), String(it.dongia||0), String(it.trigia||0)];
          extraLines.push(arr.map((v:any)=>`"${String(v).replace(/"/g,'""')}"`).join(','));
        });
      });
      if (extraLines.length) {
        const blob2 = new Blob([[...lines, ...extraLines].join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url2 = URL.createObjectURL(blob2);
        const a2 = document.createElement('a');
        a2.href = url2; a2.download = 'employee_activity.csv'; a2.click();
        URL.revokeObjectURL(url2);
        return;
      }
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const name = reportType === 'employees'
      ? `employees_${selectedBranch}.csv`
      : reportType === 'materials'
        ? 'materials.csv'
        : reportType === 'monthly'
          ? `monthly_${ioType}_${monthFrom}_${monthTo}.csv`
          : reportType === 'ordersNoReceipts'
            ? 'orders_no_receipts.csv'
            : reportType === 'summaryIO'
              ? 'summary_io.csv'
              : 'employee_activity.csv';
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
              <MenuItem value="employeeActivity">Hoạt động nhân viên</MenuItem>
              <MenuItem value="summaryIO">Tổng hợp nhập xuất</MenuItem>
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
          {reportType === 'employeeActivity' && (
            <>
              <FormControl size="small" sx={{ minWidth: 220 }}>
                <InputLabel>Nhân viên</InputLabel>
                <Select label="Nhân viên" value={selectedEmp} onChange={(e)=> setSelectedEmp(e.target.value as number)}>
                  {employees.map(e => (
                    <MenuItem key={e.MANV} value={e.MANV}>{`${e.HO} ${e.TEN}`}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="body2">Từ ngày</Typography>
                <input type="date" value={dateFrom} onChange={(e)=> setDateFrom(e.target.value)} />
                <Typography variant="body2">Đến ngày</Typography>
                <input type="date" value={dateTo} onChange={(e)=> setDateTo(e.target.value)} />
              </Box>
            </>
          )}
          {reportType === 'summaryIO' && (
            <>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="body2">Từ ngày</Typography>
                <input type="date" value={dateFrom} onChange={(e)=> setDateFrom(e.target.value)} />
                <Typography variant="body2">Đến ngày</Typography>
                <input type="date" value={dateTo} onChange={(e)=> setDateTo(e.target.value)} />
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
        <Table size="small" key={reportType}>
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
            ) : reportType === 'ordersNoReceipts' ? (
              <TableRow>
                <TableCell>MSĐĐH</TableCell>
                <TableCell>Ngày lập</TableCell>
                <TableCell>Nhà cung cấp</TableCell>
                <TableCell>Họ tên nhân viên</TableCell>
                <TableCell>Tên vật tư</TableCell>
                <TableCell align="right">Số lượng đặt</TableCell>
                <TableCell align="right">Đơn giá</TableCell>
              </TableRow>
            ) : reportType === 'summaryIO' ? (
              <TableRow>
                <TableCell>Ngày</TableCell>
                <TableCell align="right">Nhập</TableCell>
                <TableCell align="right">Tỷ lệ</TableCell>
                <TableCell align="right">Xuất</TableCell>
                <TableCell align="right">Tỷ lệ</TableCell>
              </TableRow>
            ) : (
              <TableRow>
                <TableCell>Ngày</TableCell>
                <TableCell>Số phiếu</TableCell>
                <TableCell>Loại phiếu</TableCell>
                <TableCell>Khách hàng</TableCell>
                <TableCell>Tên vật tư</TableCell>
                <TableCell align="right">Số lượng</TableCell>
                <TableCell align="right">Đơn giá</TableCell>
                <TableCell align="right">Trị giá</TableCell>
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
                  <TableCell>{(typeof r.month === 'number' && typeof r.year === 'number') ? `${String(r.month).padStart(2,'0')}/${r.year}` : ''}</TableCell>
                  <TableCell>{r.TENVT || ''}</TableCell>
                  <TableCell align="right">{r.total_qty}</TableCell>
                  <TableCell align="right">{r.total_value}</TableCell>
                </TableRow>
              ) : reportType === 'ordersNoReceipts' ? (
                <TableRow key={`${r.MasoDDH}-${r.TenVatTu}-${r.SoLuongDat}`}>
                  <TableCell>{r.MasoDDH}</TableCell>
                  <TableCell>{r.NgayLap || ''}</TableCell>
                  <TableCell>{r.NhaCC || ''}</TableCell>
                  <TableCell>{r.HoTenNhanVien || ''}</TableCell>
                  <TableCell>{r.TenVatTu || ''}</TableCell>
                  <TableCell align="right">{r.SoLuongDat}</TableCell>
                  <TableCell align="right">{r.DonGia}</TableCell>
                </TableRow>
              ) : reportType === 'summaryIO' ? (
                <TableRow key={r.date}>
                  <TableCell>{r.date}</TableCell>
                  <TableCell align="right">{r.import_amount}</TableCell>
                  <TableCell align="right">{(r.import_percent ?? 0).toFixed(2)}%</TableCell>
                  <TableCell align="right">{r.export_amount}</TableCell>
                  <TableCell align="right">{(r.export_percent ?? 0).toFixed(2)}%</TableCell>
                </TableRow>
              ) : (
                // employee activity complex rendering: per section
                <React.Fragment key={r.manv || 'emp-act'}>
                  {/* Header info */}
                  <TableRow>
                    <TableCell colSpan={8}>
                      <b>HOẠT ĐỘNG NHÂN VIÊN</b> – Họ tên: {r.employee_name || ''} – Từ: {r.from} đến: {r.to}
                    </TableCell>
                  </TableRow>
                  {(Array.isArray(r.sections) ? r.sections : []).map((s:any) => (
                    <React.Fragment key={`${s.year}-${s.month}`}>
                      <TableRow>
                        <TableCell colSpan={8}><b>Tháng: {String(s.month).padStart(2,'0')}/{s.year}</b></TableCell>
                      </TableRow>
                      {(Array.isArray(s.items) ? s.items : []).map((it:any, idx:number) => (
                        <TableRow key={`${s.year}-${s.month}-${idx}`}>
                          <TableCell>{it.date}</TableCell>
                          <TableCell>{it.so_phieu}</TableCell>
                          <TableCell>{it.loai}</TableCell>
                          <TableCell>{it.khachhang}</TableCell>
                          <TableCell>{it.tenvt}</TableCell>
                          <TableCell align="right">{it.soluong}</TableCell>
                          <TableCell align="right">{it.dongia}</TableCell>
                          <TableCell align="right">{it.trigia}</TableCell>
                        </TableRow>
                      ))}
                      <TableRow>
                        <TableCell colSpan={5} align="right"><b>Tổng tháng {String(s.month).padStart(2,'0')}/{s.year}</b></TableCell>
                        <TableCell align="right"><b>{s.subtotal_qty}</b></TableCell>
                        <TableCell></TableCell>
                        <TableCell align="right"><b>{s.subtotal_value}</b></TableCell>
                      </TableRow>
                    </React.Fragment>
                  ))}
                  <TableRow>
                    <TableCell colSpan={5} align="right"><b>Tổng cộng</b></TableCell>
                    <TableCell align="right"><b>{r.grand_qty}</b></TableCell>
                    <TableCell></TableCell>
                    <TableCell align="right"><b>{r.grand_value}</b></TableCell>
                  </TableRow>
                </React.Fragment>
              )
            ))}
            {reportType === 'summaryIO' && summaryTotals && (
              <TableRow>
                <TableCell><b>CỘNG</b></TableCell>
                <TableCell align="right"><b>{summaryTotals.total_import ?? 0}</b></TableCell>
                <TableCell></TableCell>
                <TableCell align="right"><b>{summaryTotals.total_export ?? 0}</b></TableCell>
                <TableCell></TableCell>
              </TableRow>
            )}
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
