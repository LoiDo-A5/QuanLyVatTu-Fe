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

const Reports: React.FC<ReportsProps> = ({ branch, canPickBranch }) => {
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState<EmployeeRow[]>([]);
  const [err, setErr] = useState<string>('');
  const [selectedBranch, setSelectedBranch] = useState<BranchCode>(branch);

  useEffect(() => { setSelectedBranch(branch as BranchCode); }, [branch]);

  const fetchReport = async (b: BranchCode) => {
    setLoading(true);
    setErr('');
    try {
      const url = canPickBranch
        ? `http://localhost:8000/api/qlvt/reports/employees/?branch=${b}`
        : `http://localhost:8000/api/qlvt/reports/employees/`;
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
    const headers = ['MANV','HO','TEN','DIACHI','NGAYSINH','LUONG','MACN'];
    const lines = [headers.join(',')].concat(
      rows.map(r => [r.MANV, r.HO, r.TEN, r.DIACHI||'', r.NGAYSINH||'', r.LUONG, r.MACN].map(v => `"${String(v).replace(/"/g,'""')}"`).join(','))
    );
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `employees_${selectedBranch}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Paper sx={{ p: 2 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h6">Báo cáo: Danh sách Nhân viên</Typography>
        <Stack direction="row" spacing={1}>
          {canPickBranch ? (
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>Chi nhánh</InputLabel>
              <Select label="Chi nhánh" value={selectedBranch} onChange={(e)=> setSelectedBranch(e.target.value as BranchCode)}>
                <MenuItem value="CN1">CN1</MenuItem>
                <MenuItem value="CN2">CN2</MenuItem>
              </Select>
            </FormControl>
          ) : (
            <Box sx={{ px: 2, py: 1, fontSize: 14 }}>Chi nhánh: <b>{branch}</b></Box>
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
            <TableRow>
              <TableCell>Mã NV</TableCell>
              <TableCell>Họ</TableCell>
              <TableCell>Tên</TableCell>
              <TableCell>Địa chỉ</TableCell>
              <TableCell>Ngày sinh</TableCell>
              <TableCell align="right">Lương</TableCell>
              <TableCell>MACN</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.MANV}>
                <TableCell>{r.MANV}</TableCell>
                <TableCell>{r.HO}</TableCell>
                <TableCell>{r.TEN}</TableCell>
                <TableCell>{r.DIACHI}</TableCell>
                <TableCell>{r.NGAYSINH}</TableCell>
                <TableCell align="right">{r.LUONG}</TableCell>
                <TableCell>{r.MACN}</TableCell>
              </TableRow>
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
