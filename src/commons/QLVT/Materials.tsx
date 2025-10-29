import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, CircularProgress, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { qlvtMaterials } from '@/utils/apis/qlvt';
import { ToastTopHelper } from '@/utils/utils';

export interface MaterialRow {
  MAVT: string; // nChar(4)
  TENVT: string; // nvarchar(30) unique
  DVT: string;   // nvarchar(15)
  SoLuongTon: number; // int >= 0
  _isNew?: boolean;
  __id?: string; // stable local id for editing map
}

const emptyRow: MaterialRow = {
  MAVT: '',
  TENVT: '',
  DVT: '',
  SoLuongTon: 0,
  _isNew: true,
};

interface MaterialsProps {
  readOnly?: boolean;
  canCreateDelete?: boolean;
}

const Materials: React.FC<MaterialsProps> = ({ readOnly = false, canCreateDelete = true }) => {
  const [rows, setRows] = useState<MaterialRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<Record<string, MaterialRow>>({}); // key by MAVT or 'new-index'
  const snapshotRef = useRef<MaterialRow[] | null>(null); // for Undo

  const fetchList = async () => {
    setLoading(true);
    const res = await qlvtMaterials.list();
    if (res.success) {
      const data = Array.isArray(res.data) ? res.data : res.data?.results || [];
      // Attach stable __id for existing rows based on MAVT
      const withIds = data.map((r: MaterialRow) => ({ ...r, __id: r.__id || r.MAVT || `row_${r.MAVT}` }));
      setRows(withIds);
    } else {
      ToastTopHelper.error('Tải danh mục vật tư thất bại');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchList();
    snapshotRef.current = null;
    setEditing({});
  }, []);

  const startEditSnapshot = () => {
    if (!snapshotRef.current) {
      snapshotRef.current = JSON.parse(JSON.stringify(rows));
    }
  };

  const handleFieldChange = (idx: number, field: keyof MaterialRow, value: any) => {
    startEditSnapshot();
    setRows(prev => {
      const next = [...prev];
      // Normalize MAVT: 4 chars uppercase; clamp length client-side
      if (field === 'MAVT') {
        const v = String(value || '').toUpperCase().slice(0, 4);
        next[idx] = { ...next[idx], MAVT: v } as MaterialRow;
      } else if (field === 'TENVT') {
        next[idx] = { ...next[idx], TENVT: String(value || '') } as MaterialRow;
      } else if (field === 'DVT') {
        next[idx] = { ...next[idx], DVT: String(value || '') } as MaterialRow;
      } else if (field === 'SoLuongTon') {
        const n = Number(value);
        next[idx] = { ...next[idx], SoLuongTon: Number.isFinite(n) ? n : 0 } as MaterialRow;
      } else {
        next[idx] = { ...next[idx], [field]: value } as MaterialRow;
      }
      const keyId = next[idx].__id || next[idx].MAVT || `idx-${idx}`;
      setEditing(e => ({ ...e, [keyId]: next[idx] }));
      return next;
    });
  };

  const handleAdd = () => {
    if (readOnly || !canCreateDelete) return;
    startEditSnapshot();
    const id = `row_${Date.now()}_${Math.random().toString(36).slice(2,8)}`;
    setRows(prev => [{ ...emptyRow, __id: id }, ...prev]);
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
      // do not allow creating brand new rows when creation is disabled
      changed = changed.filter(r => !r._isNew);
    }

    console.log('changed', changed)
    if (changed.length === 0) {
      ToastTopHelper.success('Không có thay đổi để ghi');
      return;
    }

    // Validate client-side
    for (const r of changed) {
      if (!r.MAVT || r.MAVT.length !== 4) {
        ToastTopHelper.error('Mã vật tư phải có 4 ký tự');
        return;
      }
      if (!r.TENVT || !String(r.TENVT).trim()) {
        ToastTopHelper.error('Tên vật tư bắt buộc');
        return;
      }
      if (!r.DVT || !String(r.DVT).trim()) {
        ToastTopHelper.error('Đơn vị tính bắt buộc');
        return;
      }
      const slt = Number(r.SoLuongTon);
      if (Number.isNaN(slt) || slt < 0) {
        ToastTopHelper.error('Số lượng tồn phải >= 0');
        return;
      }
    }

    setLoading(true);
    try {
      for (const item of changed) {
        const payload = {
          MAVT: String(item.MAVT).trim(),
          TENVT: String(item.TENVT).trim(),
          DVT: String(item.DVT).trim(),
          SoLuongTon: Number(item.SoLuongTon) || 0,
        };
        if (item._isNew) {
          if (canCreateDelete) {
            const { success } = await qlvtMaterials.create(payload);
            if (!success) throw new Error('Create vật tư thất bại');
          }
        } else {
          const { success } = await qlvtMaterials.update(item.MAVT, payload);
          if (!success) throw new Error('Update vật tư thất bại');
        }
      }
      ToastTopHelper.success('Đã ghi thay đổi');
      snapshotRef.current = null;
      setEditing({});
      await fetchList();
    } catch (e) {
      ToastTopHelper.error('Ghi dữ liệu vật tư thất bại');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (idx: number) => {
    if (readOnly || !canCreateDelete) return;
    const row = rows[idx];
    if (row._isNew) {
      startEditSnapshot();
      const id = row.__id || row.MAVT || `idx-${idx}`;
      setRows(prev => prev.filter((_, i) => i !== idx));
      setEditing(e => {
        const copy = { ...e } as Record<string, MaterialRow>;
        delete copy[id];
        return copy;
      });
      return;
    }
    setLoading(true);
    try {
      const { success } = await qlvtMaterials.remove(row.MAVT);
      if (!success) throw new Error('Delete vật tư thất bại');
      ToastTopHelper.success('Đã xóa vật tư');
      await fetchList();
    } catch (e) {
      ToastTopHelper.error('Xóa vật tư thất bại');
    } finally {
      setLoading(false);
    }
  };

  const columns = useMemo(() => ([
    { key: 'MAVT', label: 'Mã VT', width: 100 },
    { key: 'TENVT', label: 'Tên vật tư', width: 220 },
    { key: 'DVT', label: 'Đơn vị tính', width: 160 },
    { key: 'SoLuongTon', label: 'Số lượng tồn', width: 160 },
  ]), []);

  return (
    <Paper sx={{ p: 2 }}>
      <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h6">Danh mục Vật tư</Typography>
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
              <TableRow key={row.MAVT || `new-${idx}`}>
                <TableCell>
                  <TextField size="small" required inputProps={{ maxLength: 4 }} value={row.MAVT} disabled={!row._isNew || readOnly} onChange={(e) => handleFieldChange(idx, 'MAVT', e.target.value)} />
                </TableCell>
                <TableCell>
                  <TextField size="small" required value={row.TENVT} onChange={(e) => handleFieldChange(idx, 'TENVT', e.target.value)} disabled={readOnly} />
                </TableCell>
                <TableCell>
                  <TextField size="small" required value={row.DVT} onChange={(e) => handleFieldChange(idx, 'DVT', e.target.value)} disabled={readOnly} />
                </TableCell>
                <TableCell>
                  <TextField size="small" type="number" value={row.SoLuongTon} onChange={(e) => handleFieldChange(idx, 'SoLuongTon', Number(e.target.value))} disabled={readOnly} />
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

export default Materials;
