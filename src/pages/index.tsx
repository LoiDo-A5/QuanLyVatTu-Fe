import React, { useState } from 'react';
import HeaderPage from '@/commons/HeaderPage';
import FooterPage from '@/commons/FooterPage';
import { Box, Container, Tabs, Tab, Typography, Paper, Stack } from '@mui/material';
import BranchSelector, { BranchCode } from '@/commons/QLVT/BranchSelector';
import Employees from '@/commons/QLVT/Employees';
import { reactLocalStorage } from 'reactjs-localstorage';

const HomePage: React.FC = () => {
    const [tab, setTab] = useState<string>('employees');
    // Avoid SSR localStorage access: initialize to CN1 then hydrate on client
    const [branch, setBranch] = useState<BranchCode>('CN1');
    React.useEffect(() => {
        try {
            const saved = reactLocalStorage.get('activeBranch');
            if (saved === 'CN1' || saved === 'CN2') {
                setBranch(saved as BranchCode);
            }
        } catch (_) {}
    }, []);

    const handleChange = (_e: React.SyntheticEvent, value: string) => {
        setTab(value);
    };

    return (
        <>
            <HeaderPage />

            {/* Main content area with spacing for fixed Header and Footer */}
            <Box sx={{
                minHeight: '100vh',
                width: '100%',
                pt: 10, // space for fixed AppBar
                pb: 12, // space for fixed Footer
                backgroundColor: '#f5f5f5',
            }}>
                <Container maxWidth="lg">
                    <Paper elevation={1} sx={{ mb: 2, p: 1 }}>
                        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 1 }}>
                            <Tabs
                                value={tab}
                                onChange={handleChange}
                                variant="scrollable"
                                scrollButtons="auto"
                                aria-label="QLVT sections"
                            >
                                <Tab label="Nhân viên" value="employees" />
                                <Tab label="Vật tư" value="materials" />
                                <Tab label="Kho" value="warehouses" />
                                <Tab label="Đơn đặt hàng" value="orders" />
                                <Tab label="Phiếu nhập" value="receipts-in" />
                                <Tab label="Phiếu xuất" value="receipts-out" />
                            </Tabs>
                            <BranchSelector branch={branch} onChange={setBranch} />
                        </Stack>
                    </Paper>

                    {/* Placeholders for future implementations */}
                    {tab === 'employees' && (
                        <Employees branch={branch} />
                    )}

                    {tab === 'materials' && (
                        <Paper sx={{ p: 2 }}>
                            <Typography variant="h6" gutterBottom>
                                Danh mục Vật tư
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                TODO: Bảng CRUD vật tư + Thêm, Xóa, Ghi, Undo, Reload, Thoát.
                            </Typography>
                        </Paper>
                    )}

                    {tab === 'warehouses' && (
                        <Paper sx={{ p: 2 }}>
                            <Typography variant="h6" gutterBottom>
                                Danh mục Kho (theo chi nhánh)
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                TODO: Bảng CRUD kho + Thêm, Xóa, Ghi, Undo, Reload, Chuyển chi nhánh, Thoát.
                            </Typography>
                        </Paper>
                    )}

                    {tab === 'orders' && (
                        <Paper sx={{ p: 2 }}>
                            <Typography variant="h6" gutterBottom>
                                Đơn đặt hàng (SubForm)
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                TODO: Form master (MasoDDH, NhaCC, MANV, MAKHO) + lưới chi tiết (MAVT, SOLUONG, DONGIA), Ghi/Undo/Reload.
                            </Typography>
                        </Paper>
                    )}

                    {tab === 'receipts-in' && (
                        <Paper sx={{ p: 2 }}>
                            <Typography variant="h6" gutterBottom>
                                Phiếu nhập (SubForm)
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                TODO: Form master (MAPN, MasoDDH, MANV, MAKHO) + lưới chi tiết (MAVT, SOLUONG, DONGIA). Ràng buộc: không nhập vượt số lượng đã đặt.
                            </Typography>
                        </Paper>
                    )}

                    {tab === 'receipts-out' && (
                        <Paper sx={{ p: 2 }}>
                            <Typography variant="h6" gutterBottom>
                                Phiếu xuất (SubForm)
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                TODO: Form master (MAPX, HOTENKH, MANV, MAKHO) + lưới chi tiết (MAVT, SOLUONG, DONGIA). Ràng buộc: không xuất vượt tồn kho.
                            </Typography>
                        </Paper>
                    )}
                </Container>
            </Box>

            <FooterPage />
        </>
    );
};

export default HomePage;
