import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button, CircularProgress, Divider, Grid, IconButton, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { qlvtReceiptsIn, qlvtOrders, qlvtEmployees, qlvtWarehouses, qlvtMaterials } from '@/utils/apis/qlvt';
import { ToastTopHelper } from '@/utils/utils';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';

interface ReceiptsInProps {
  branch: 'CN1' | 'CN2';
  readOnly?: boolean;
  canCreateDelete?: boolean;
}

interface PNMasterForm {
  MAPN: string;
  MasoDDH: string;
  MANV: number | '';
  MAKHO: string;
}

interface PNDetailRow {
  MAVT: string;
  SOLUONG: number;
  DONGIA: number;
  __id: string;
}

const emptyMaster = (): PNMasterForm => ({ MAPN: '', MasoDDH: '', MANV: '', MAKHO: '' });
const newDetail = (): PNDetailRow => ({ MAVT: '', SOLUONG: 1, DONGIA: 0, __id: `row_${Date.now()}_${Math.random().toString(36).slice(2,8)}` });

const ReceiptsIn: React.FC<ReceiptsInProps> = ({ branch, readOnly = false, canCreateDelete = true }) => {
  const [list, setList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);

  const [master, setMaster] = useState<PNMasterForm>(emptyMaster());
  const [details, setDetails] = useState<PNDetailRow[]>([newDetail()]);
  const snapshotRef = useRef<{ master: PNMasterForm; details: PNDetailRow[] } | null>(null);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [listRes, ordersRes, empRes, khoRes, vtRes] = await Promise.all([
        qlvtReceiptsIn.list(branch),
        qlvtOrders.list(branch),
        qlvtEmployees.list(branch),
        qlvtWarehouses.list(branch),
        qlvtMaterials.list(),
      ]);
      if (listRes.success) setList(Array.isArray(listRes.data) ? listRes.data : listRes.data?.results || []);
      if (ordersRes.success) setOrders(Array.isArray(ordersRes.data) ? ordersRes.data : ordersRes.data?.results || []);
      if (empRes.success) setEmployees(Array.isArray(empRes.data) ? empRes.data : empRes.data?.results || []);
      if (khoRes.success) setWarehouses(Array.isArray(khoRes.data) ? khoRes.data : khoRes.data?.results || []);
      if (vtRes.success) setMaterials(Array.isArray(vtRes.data) ? vtRes.data : vtRes.data?.results || []);
    } catch (e) {
      ToastTopHelper.error('Tải phiếu nhập/đơn hàng/nhân viên/kho/vật tư thất bại');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    snapshotRef.current = null;
    setMaster(emptyMaster());
    setDetails([newDetail()]);
  }, [branch]);

  const startSnapshot = () => {
    if (!snapshotRef.current) {
      snapshotRef.current = { master: JSON.parse(JSON.stringify(master)), details: JSON.parse(JSON.stringify(details)) };
    }
  };

  const handleMasterChange = (field: keyof PNMasterForm, value: any) => {
    if (readOnly) return;
    startSnapshot();
    setMaster(prev => {
      if (field === 'MAPN') return { ...prev, MAPN: String(value || '').toUpperCase().slice(0, 8) };
      if (field === 'MasoDDH') return { ...prev, MasoDDH: String(value || '').toUpperCase().slice(0, 8) };
      if (field === 'MANV') return { ...prev, MANV: value === '' ? '' : Number(value) };
      if (field === 'MAKHO') return { ...prev, MAKHO: String(value || '').toUpperCase().slice(0, 4) };
      return { ...prev, [field]: value } as any;
    });
  };

  const handleDetailChange = (idx: number, field: keyof PNDetailRow, value: any) => {
    if (readOnly) return;
    startSnapshot();
    setDetails(prev => {
      const next = [...prev];
      if (field === 'MAVT') next[idx] = { ...next[idx], MAVT: String(value || '').toUpperCase().slice(0, 4) };
      else if (field === 'SOLUONG') next[idx] = { ...next[idx], SOLUONG: Math.max(1, Number(value) || 1) };
      else if (field === 'DONGIA') next[idx] = { ...next[idx], DONGIA: Math.max(0, Number(value) || 0) };
      else next[idx] = { ...next[idx], [field]: value } as any;
      return next;
    });
  };

  const addDetail = () => {
    if (!canCreateDelete) return;
    startSnapshot();
    setDetails(prev => [...prev, newDetail()]);
  };

  const removeDetail = (idx: number) => {
    if (!canCreateDelete) return;
    startSnapshot();
    setDetails(prev => prev.filter((_, i) => i !== idx));
  };

  const handleUndo = () => {
    if (readOnly) return;
    if (snapshotRef.current) {
      setMaster(snapshotRef.current.master);
      setDetails(snapshotRef.current.details);
      snapshotRef.current = null;
      ToastTopHelper.success('Đã hoàn tác thay đổi');
    } else {
      ToastTopHelper.success('Không có thay đổi để hoàn tác');
    }
  };

  const handleReload = () => {
    snapshotRef.current = null;
    setMaster(emptyMaster());
    setDetails([newDetail()]);
    fetchAll();
  };

  const validate = (): boolean => {
    if (!master.MAPN || master.MAPN.length !== 8) { ToastTopHelper.error('Mã phiếu nhập phải đủ 8 ký tự'); return false; }
    if (!master.MasoDDH || master.MasoDDH.length !== 8) { ToastTopHelper.error('Mã đơn đặt hàng phải đủ 8 ký tự'); return false; }
    if (!master.MANV) { ToastTopHelper.error('Nhân viên bắt buộc'); return false; }
    if (!master.MAKHO || master.MAKHO.length !== 4) { ToastTopHelper.error('Mã kho phải 4 ký tự'); return false; }
    if (!details.length) { ToastTopHelper.error('Cần ít nhất 1 dòng chi tiết'); return false; }
    for (const d of details) {
      if (!d.MAVT || d.MAVT.length !== 4) { ToastTopHelper.error('Mã vật tư chi tiết phải 4 ký tự'); return false; }
      if (!(d.SOLUONG > 0)) { ToastTopHelper.error('Số lượng chi tiết phải > 0'); return false; }
      if (!(d.DONGIA >= 0)) { ToastTopHelper.error('Đơn giá chi tiết phải >= 0'); return false; }
    }
    return true;
  };

  const handleSave = async () => {
    if (!canCreateDelete) return;
    if (!validate()) return;
    setLoading(true);
    try {
      const payload = {
        MAPN: master.MAPN,
        MasoDDH: master.MasoDDH,
        MANV: master.MANV,
        MAKHO: master.MAKHO,
        details: details.map(d => ({ MAVT: d.MAVT, SOLUONG: d.SOLUONG, DONGIA: d.DONGIA })),
      };
      const res = await qlvtReceiptsIn.create(payload, branch);
      if (res.success) {
        ToastTopHelper.success('Đã tạo phiếu nhập');
        handleReload();
      } else {
        ToastTopHelper.error('Tạo phiếu nhập thất bại');
      }
    } catch (e: any) {
      ToastTopHelper.error('Tạo phiếu nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper sx={{ p: 2 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h6">Phiếu nhập (CN: {branch})</Typography>
        <Stack direction="row" spacing={1}>
          {!readOnly && canCreateDelete && (
            <>
              <Button variant="outlined" size="small" onClick={handleUndo}>Undo</Button>
              <Button variant="contained" size="small" color="success" onClick={handleSave}>Ghi</Button>
            </>
          )}
          <Button variant="outlined" size="small" color="error" onClick={handleReload}>Reload</Button>
        </Stack>
      </Stack>

      <Grid container spacing={2}>
        <Grid item xs={12} md={5}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="subtitle1" gutterBottom>Thông tin chính</Typography>
            <Stack spacing={2}>
              <TextField label="Mã PN" size="small" value={master.MAPN} inputProps={{ maxLength: 8 }} onChange={(e)=>handleMasterChange('MAPN', e.target.value)} disabled={readOnly} />
              <TextField select label="Mã ĐĐH" size="small" value={master.MasoDDH} onChange={(e)=>handleMasterChange('MasoDDH', e.target.value)} disabled={readOnly}>
                {orders.map((o:any)=> (
                  <MenuItem key={o.MasoDDH} value={o.MasoDDH}>{o.MasoDDH} - {o.NhaCC}</MenuItem>
                ))}
              </TextField>
              <TextField select label="Nhân viên" size="small" value={master.MANV} onChange={(e)=>handleMasterChange('MANV', e.target.value)} disabled={readOnly}>
                {employees.map((nv:any)=> (
                  <MenuItem key={nv.MANV} value={nv.MANV}>{nv.MANV} - {nv.HO} {nv.TEN}</MenuItem>
                ))}
              </TextField>
              <TextField select label="Kho" size="small" value={master.MAKHO} onChange={(e)=>handleMasterChange('MAKHO', e.target.value)} disabled={readOnly}>
                {warehouses.map((k:any)=> (
                  <MenuItem key={k.MAKHO} value={k.MAKHO}>{k.MAKHO} - {k.TENKHO}</MenuItem>
                ))}
              </TextField>
            </Stack>
          </Paper>
        </Grid>

        <Grid item xs={12} md={7}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
              <Typography variant="subtitle1">Chi tiết</Typography>
              {!readOnly && canCreateDelete && (
                <Button startIcon={<AddIcon />} size="small" onClick={addDetail}>Thêm dòng</Button>
              )}
            </Stack>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Mã VT</TableCell>
                    <TableCell>Tên vật tư</TableCell>
                    <TableCell align="right">Số lượng</TableCell>
                    <TableCell align="right">Đơn giá</TableCell>
                    <TableCell align="right">Hành động</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {details.map((d, idx)=> (
                    <TableRow key={d.__id}>
                      <TableCell>
                        <TextField select size="small" value={d.MAVT} onChange={(e)=>handleDetailChange(idx,'MAVT', e.target.value)} disabled={readOnly}>
                          {materials.map((vt:any)=> (
                            <MenuItem key={vt.MAVT} value={vt.MAVT}>{vt.MAVT}</MenuItem>
                          ))}
                        </TextField>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{materials.find((vt:any)=> vt.MAVT===d.MAVT)?.TENVT || ''}</Typography>
                      </TableCell>
                      <TableCell align="right">
                        <TextField size="small" type="number" inputProps={{ min:1 }} value={d.SOLUONG} onChange={(e)=>handleDetailChange(idx,'SOLUONG', e.target.value)} disabled={readOnly} />
                      </TableCell>
                      <TableCell align="right">
                        <TextField size="small" type="number" inputProps={{ min:0, step: 0.01 }} value={d.DONGIA} onChange={(e)=>handleDetailChange(idx,'DONGIA', e.target.value)} disabled={readOnly} />
                      </TableCell>
                      <TableCell align="right">
                        {!readOnly && canCreateDelete && (
                          <IconButton size="small" onClick={()=>removeDetail(idx)}><DeleteIcon fontSize="small" /></IconButton>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>
      </Grid>

      <Divider sx={{ my: 2 }} />

      <Typography variant="subtitle2" gutterBottom>Danh sách phiếu nhập (theo chi nhánh)</Typography>
      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Mã PN</TableCell>
              <TableCell>Ngày</TableCell>
              <TableCell>Mã ĐĐH</TableCell>
              <TableCell>MANV</TableCell>
              <TableCell>MAKHO</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {list.map((o:any)=> (
              <TableRow key={o.MAPN}>
                <TableCell>{o.MAPN}</TableCell>
                <TableCell>{o.NGAY}</TableCell>
                <TableCell>{o.MasoDDH}</TableCell>
                <TableCell>{o.MANV}</TableCell>
                <TableCell>{o.MAKHO}</TableCell>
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

export default ReceiptsIn;
