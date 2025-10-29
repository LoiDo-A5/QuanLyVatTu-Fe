import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button, CircularProgress, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { qlvtWarehouses } from '@/utils/apis/qlvt';
import { ToastTopHelper } from '@/utils/utils';

export interface WarehouseRow {
  MAKHO: string; // nChar(4)
  TENKHO: string; // nvarchar(30) unique
  DIACHI?: string; // nvarchar(100)
  MACN: string; // nChar(10) - CN1/CN2
  _isNew?: boolean;
  __id?: string; // stable id for editing map and rendering
}

interface WarehousesProps {
  branch: 'CN1' | 'CN2';
  readOnly?: boolean;
  canCreateDelete?: boolean;
}

const emptyRow = (branch: 'CN1' | 'CN2'): WarehouseRow => ({
  MAKHO: '',
  TENKHO: '',
  DIACHI: '',
  MACN: branch,
  _isNew: true,
});

const Warehouses: React.FC<WarehousesProps> = ({ branch, readOnly = false, canCreateDelete = true }) => {
  const [rows, setRows] = useState<WarehouseRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<Record<string, WarehouseRow>>({}); // key by MAKHO or new-index
  const snapshotRef = useRef<WarehouseRow[] | null>(null);

  const fetchList = async () => {
    setLoading(true);
    const res = await qlvtWarehouses.list(branch);
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
      const withIds = data.map((r: WarehouseRow) => ({ ...r, __id: r.__id || r.MAKHO || `row_${r.MAKHO}` }));
      setRows(withIds);
    } else {
      ToastTopHelper.error('Tải danh sách kho thất bại');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchList();
    snapshotRef.current = null;
    setEditing({});
  }, [branch]);

  const startEditSnapshot = () => {
    if (!snapshotRef.current) {
      snapshotRef.current = JSON.parse(JSON.stringify(rows));
    }
  };

  const handleFieldChange = (idx: number, field: keyof WarehouseRow, value: any) => {
    startEditSnapshot();
    setRows(prev => {
      const next = [...prev];
      if (field === 'MAKHO') {
        const v = String(value || '').toUpperCase().slice(0, 4);
        next[idx] = { ...next[idx], MAKHO: v } as WarehouseRow;
      } else if (field === 'TENKHO') {
        next[idx] = { ...next[idx], TENKHO: String(value || '') } as WarehouseRow;
      } else if (field === 'DIACHI') {
        next[idx] = { ...next[idx], DIACHI: String(value || '') } as WarehouseRow;
      } else {
        next[idx] = { ...next[idx], [field]: value } as WarehouseRow;
      }
      const keyId = next[idx].__id || next[idx].MAKHO || `idx-${idx}`;
      setEditing(e => ({ ...e, [keyId]: next[idx] }));
      return next;
    });
  };

  const handleAdd = () => {
    if (readOnly || !canCreateDelete) return;
    startEditSnapshot();
    const id = `row_${Date.now()}_${Math.random().toString(36).slice(2,8)}`;
    setRows(prev => [{ ...emptyRow(branch), __id: id }, ...prev]);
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
    if (!canCreateDelete) {
      changed = changed.filter(r => !r._isNew);
      if (!changed.length) {
        ToastTopHelper.success('Không có thay đổi để ghi');
        return;
      }
    }
    if (!changed.length) {
      ToastTopHelper.success('Không có thay đổi để ghi');
      return;
    }

    // Validate
    console.log('changed', changed)
    for (const r of changed) {
      if (!r.MAKHO || r.MAKHO.length !== 4) {
        ToastTopHelper.error('Mã kho phải 4 ký tự');
        return;
      }
      if (!r.TENKHO) {
        ToastTopHelper.error('Tên kho bắt buộc');
        return;
      }
    }

    setLoading(true);
    try {
      for (const item of changed) {
        const payload: any = {
          MAKHO: String(item.MAKHO).trim(),
          TENKHO: String(item.TENKHO).trim(),
          DIACHI: (item.DIACHI || '').trim(),
          MACN: branch,
        };
        if (item._isNew) {
          if (canCreateDelete) {
            const { success } = await qlvtWarehouses.create(payload, branch);
            if (!success) throw new Error('Create kho thất bại');
          }
        } else {
          const { success } = await qlvtWarehouses.update(item.MAKHO, payload, branch);
          if (!success) throw new Error('Update kho thất bại');
        }
      }
      ToastTopHelper.success('Đã ghi thay đổi');
      snapshotRef.current = null;
      setEditing({});
      await fetchList();
    } catch (e) {
      ToastTopHelper.error('Ghi kho thất bại');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (idx: number) => {
    if (readOnly || !canCreateDelete) return;
    const row = rows[idx];
    if (row._isNew) {
      startEditSnapshot();
      const id = row.__id || row.MAKHO || `idx-${idx}`;
      setRows(prev => prev.filter((_, i) => i !== idx));
      setEditing(e => {
        const copy = { ...e } as Record<string, WarehouseRow>;
        delete copy[id];
        return copy;
      });
      return;
    }
    setLoading(true);
    try {
      const { success } = await qlvtWarehouses.remove(row.MAKHO, branch);
      if (!success) throw new Error('Xóa kho thất bại');
      ToastTopHelper.success('Đã xóa kho');
      await fetchList();
    } catch (e) {
      ToastTopHelper.error('Xóa kho thất bại');
    } finally {
      setLoading(false);
    }
  };

  const columns = useMemo(() => ([
    { key: 'MAKHO', label: 'Mã kho', width: 120 },
    { key: 'TENKHO', label: 'Tên kho', width: 220 },
    { key: 'DIACHI', label: 'Địa chỉ', width: 260 },
    { key: 'MACN', label: 'Chi nhánh', width: 120 },
  ]), []);

  return (
    <Paper sx={{ p: 2 }}>
      <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h6">Danh mục Kho (CN: {branch})</Typography>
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
          <Button variant="outlined" size="small" color="error" onClick={handleReload}>Reload</Button>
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
              <TableRow key={row.__id || row.MAKHO || `new-${idx}`}>
                <TableCell>
                  <TextField size="small" required inputProps={{ maxLength: 4 }} value={row.MAKHO} disabled={!row._isNew || readOnly} onChange={(e) => handleFieldChange(idx, 'MAKHO', e.target.value)} />
                </TableCell>
                <TableCell>
                  <TextField size="small" required value={row.TENKHO} onChange={(e) => handleFieldChange(idx, 'TENKHO', e.target.value)} disabled={readOnly} />
                </TableCell>
                <TableCell>
                  <TextField size="small" value={row.DIACHI || ''} onChange={(e) => handleFieldChange(idx, 'DIACHI', e.target.value)} disabled={readOnly} />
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

export default Warehouses;
