import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, CircularProgress, IconButton, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { qlvtEmployees } from '@/utils/apis/qlvt';
import { ToastTopHelper } from '@/utils/utils';

export interface EmployeeRow {
  MANV?: number;
  CMND: string;
  HO: string;
  TEN: string;
  DIACHI?: string;
  NGAYSINH?: string; // ISO yyyy-mm-dd
  LUONG: number;
  MACN: string; // branch code like CN1 or CN2
  TRANGTHAIXOA?: boolean;
  _isNew?: boolean;
}

interface EmployeesProps {
  branch: 'CN1' | 'CN2';
  readOnly?: boolean;
  canCreateDelete?: boolean;
}

const emptyRow = (branch: 'CN1' | 'CN2'): EmployeeRow => ({
  CMND: '',
  HO: '',
  TEN: '',
  DIACHI: '',
  NGAYSINH: '',
  LUONG: 4000000,
  MACN: branch,
  TRANGTHAIXOA: false,
  _isNew: true,
});

const Employees: React.FC<EmployeesProps> = ({ branch, readOnly = false, canCreateDelete = true }) => {
  const [rows, setRows] = useState<EmployeeRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<Record<string, EmployeeRow>>({}); // key by MANV or 'new-index'
  const snapshotRef = useRef<EmployeeRow[] | null>(null); // for Undo

  const fetchList = async () => {
    setLoading(true);
    const res = await qlvtEmployees.list(branch);
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
      setRows(data);
    } else {
      ToastTopHelper.error('Tải danh sách nhân viên thất bại');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchList();
    // reset snapshots when branch changes
    snapshotRef.current = null;
    setEditing({});
  }, [branch]);

  const startEditSnapshot = () => {
    if (!snapshotRef.current) {
      snapshotRef.current = JSON.parse(JSON.stringify(rows));
    }
  };

  const handleFieldChange = (idx: number, field: keyof EmployeeRow, value: any) => {
    startEditSnapshot();
    setRows(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value } as EmployeeRow;
      const key = next[idx].MANV != null ? String(next[idx].MANV) : `new-${idx}`;
      setEditing(e => ({ ...e, [key]: next[idx] }));
      return next;
    });
  };

  const handleAdd = () => {
    if (readOnly || !canCreateDelete) return;
    startEditSnapshot();
    setRows(prev => [emptyRow(branch), ...prev]);
  };

  const handleReload = () => {
    snapshotRef.current = null;
    setEditing({});
    fetchList();
  };

  const handleUndo = () => {
    if (readOnly) return;
    if (snapshotRef.current) {
      setRows(snapshotRef.current);
      snapshotRef.current = null;
      setEditing({});
      ToastTopHelper.success('Đã hoàn tác thay đổi tạm thời');
    } else {
      ToastTopHelper.success('Không có thay đổi để hoàn tác');
    }
  };


  const handleSave = async () => {
    if (readOnly) return;
    let changed = Object.values(editing);
    // If user cannot create/delete, do not allow creating new rows
    if (!canCreateDelete) {
      changed = changed.filter(r => r.MANV != null);
      if (!changed.length) {
        ToastTopHelper.success('Không có thay đổi để ghi');
        return;
      }
    }
    if (changed.length === 0) {
      ToastTopHelper.success('Không có thay đổi để ghi');
      return;
    }

    // Client-side validation
    // 1) Required fields and min salary for changed rows
    for (const r of changed) {
      if (!r.CMND || !r.HO || !r.TEN) {
        ToastTopHelper.error('Vui lòng nhập đầy đủ CMND, Họ, Tên');
        return;
      }
      const luong = Number(r.LUONG);
      if (!luong || luong < 4000000) {
        ToastTopHelper.error('Lương tối thiểu là 4,000,000');
        return;
      }
    }

    // 2) Duplicate CMND check across the whole table after edits
    const cmndMap = new Map<string, number[]>();
    rows.forEach((row, idx) => {
      const cmnd = (row.CMND || '').trim();
      if (!cmnd) return;
      const arr = cmndMap.get(cmnd) || [];
      arr.push(idx);
      cmndMap.set(cmnd, arr);
    });
    for (const [cmnd, indices] of cmndMap.entries()) {
      if (indices.length > 1) {
        ToastTopHelper.error(`CMND trùng lặp: ${cmnd}`);
        return;
      }
    }

    setLoading(true);
    try {
      for (const item of changed) {
        const payload: any = {
          CMND: String(item.CMND).trim(),
          HO: String(item.HO).trim(),
          TEN: String(item.TEN).trim(),
          DIACHI: (item.DIACHI || '').trim(),
          NGAYSINH: item.NGAYSINH || null,
          LUONG: Number(item.LUONG) || 4000000,
          MACN: branch,
          TRANGTHAIXOA: !!item.TRANGTHAIXOA,
        };
        if (item.MANV != null) {
          await qlvtEmployees.update(item.MANV, payload, branch);
        } else if (canCreateDelete) {
          await qlvtEmployees.create(payload, branch);
        }
      }
      ToastTopHelper.success('Đã ghi thay đổi');
      snapshotRef.current = null;
      setEditing({});
      await fetchList();
    } catch (e) {
      // axios wrappers already toast; keep a guard
      ToastTopHelper.error('Ghi dữ liệu thất bại');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (idx: number) => {
    if (readOnly || !canCreateDelete) return;
    const row = rows[idx];
    if (row.MANV == null) {
      // just remove unsaved new row
      startEditSnapshot();
      setRows(prev => prev.filter((_, i) => i !== idx));
      return;
    }
    setLoading(true);
    try {
      await qlvtEmployees.remove(row.MANV, branch);
      ToastTopHelper.success('Đã xóa nhân viên');
      await fetchList();
    } catch (e) {
      ToastTopHelper.error('Xóa nhân viên thất bại');
    } finally {
      setLoading(false);
    }
  };

  const columns = useMemo(() => ([
    { key: 'CMND', label: 'CMND', width: 140 },
    { key: 'HO', label: 'Họ', width: 160 },
    { key: 'TEN', label: 'Tên', width: 120 },
    { key: 'DIACHI', label: 'Địa chỉ', width: 200 },
    { key: 'NGAYSINH', label: 'Ngày sinh', width: 140 },
    { key: 'LUONG', label: 'Lương', width: 120 },
    { key: 'MACN', label: 'Chi nhánh', width: 100 },
  ]), []);

  return (
    <Paper sx={{ p: 2 }}>
      <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h6">Danh sách Nhân viên (CN: {branch})</Typography>
        <Stack direction="row" spacing={1}>
          {!readOnly && canCreateDelete && (
            <>
              <Button variant="contained" size="small" onClick={handleAdd}>Thêm</Button>
              <Button variant="outlined" size="small" onClick={handleUndo}>Undo</Button>
              <Button variant="contained" size="small" color="success" onClick={handleSave}>Ghi</Button>
            </>
          )}
          {!readOnly && !canCreateDelete && (
            <>
              <Button variant="outlined" size="small" onClick={handleUndo}>Undo</Button>
              <Button variant="contained" size="small" color="success" onClick={handleSave}>Ghi</Button>
            </>
          )}
          <Button variant="outlined" size="small" color="error" onClick={() => handleReload()}>Reload</Button>
        </Stack>
      </Stack>

      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              {columns.map(col => (
                <TableCell key={String(col.key)} sx={{ width: col.width }}>{col.label}</TableCell>
              ))}
              <TableCell align="right">Hành động</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row, idx) => (
              <TableRow key={row.MANV ?? `new-${idx}`}>
                <TableCell>
                  <TextField size="small" value={row.CMND} onChange={(e) => handleFieldChange(idx, 'CMND', e.target.value)} disabled={readOnly} />
                </TableCell>
                <TableCell>
                  <TextField size="small" value={row.HO} onChange={(e) => handleFieldChange(idx, 'HO', e.target.value)} disabled={readOnly} />
                </TableCell>
                <TableCell>
                  <TextField size="small" value={row.TEN} onChange={(e) => handleFieldChange(idx, 'TEN', e.target.value)} disabled={readOnly} />
                </TableCell>
                <TableCell>
                  <TextField size="small" value={row.DIACHI || ''} onChange={(e) => handleFieldChange(idx, 'DIACHI', e.target.value)} disabled={readOnly} />
                </TableCell>
                <TableCell>
                  <TextField size="small" placeholder="YYYY-MM-DD" value={row.NGAYSINH || ''} onChange={(e) => handleFieldChange(idx, 'NGAYSINH', e.target.value)} disabled={readOnly} />
                </TableCell>
                <TableCell>
                  <TextField size="small" type="number" value={row.LUONG} onChange={(e) => handleFieldChange(idx, 'LUONG', Number(e.target.value))} disabled={readOnly} />
                </TableCell>
                <TableCell>
                  <TextField size="small" value={branch} disabled />
                </TableCell>
                <TableCell align="right">
                  {!readOnly && canCreateDelete && (
                    <Button color="error" size="small" onClick={() => handleDelete(idx)}>Xóa</Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {loading && (
        <Stack direction="row" alignItems="center" justifyContent="center" sx={{ py: 2 }}>
          <CircularProgress size={20} />
          <Typography sx={{ ml: 1 }} variant="body2">Đang xử lý...</Typography>
        </Stack>
      )}
    </Paper>
  );
};

export default Employees;
