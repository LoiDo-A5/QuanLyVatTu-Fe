import React, { useState } from 'react';
import HeaderPage from '@/commons/HeaderPage';
import FooterPage from '@/commons/FooterPage';
import { Box, Container, Tabs, Tab, Typography, Paper, Stack } from '@mui/material';
import BranchSelector, { BranchCode } from '@/commons/QLVT/BranchSelector';
import Employees from '@/commons/QLVT/Employees';
import Materials from '@/commons/QLVT/Materials';
import Warehouses from '@/commons/QLVT/Warehouses';
import Orders from '@/commons/QLVT/Orders';
import ReceiptsIn from '@/commons/QLVT/ReceiptsIn';
import ReceiptsOut from '@/commons/QLVT/ReceiptsOut';
import Reports from '@/commons/QLVT/Reports';
import { reactLocalStorage } from 'reactjs-localstorage';

const HomePage: React.FC = () => {
    const [tab, setTab] = useState<string>('employees');
    // Avoid SSR localStorage access: initialize to CN1 then hydrate on client
    const [branch, setBranch] = useState<BranchCode>('CN1');
    const [role, setRole] = React.useState<{ isAdmin: boolean; isCongTy: boolean; isChiNhanh: boolean; isUser: boolean }>({ isAdmin: false, isCongTy: false, isChiNhanh: false, isUser: false });
    React.useEffect(() => {
        try {
            const saved = reactLocalStorage.get('activeBranch');
            if (saved === 'CN1' || saved === 'CN2') {
                setBranch(saved as BranchCode);
            }
        } catch (_) {}
    }, []);

    // Fetch current role and active branch from backend
    React.useEffect(() => {
        const loadMe = async () => {
            try {
                const xBranch = reactLocalStorage.get('activeBranch');
                const accessToken = reactLocalStorage.get('accessToken');
                const headers: HeadersInit = {
                  ...(typeof xBranch === 'string' && (xBranch === 'CN1' || xBranch === 'CN2') ? { 'X-Branch': xBranch as string } : {}),
                  ...(typeof accessToken === 'string' && accessToken ? { 'Authorization': `Bearer ${accessToken}` } : {}),
                };
                const url = 'http://localhost:8000/api/qlvt/health/me/';
                console.log('[health/me] GET', url, { headers });
                const res = await fetch(url, {
                    method: 'GET',
                    credentials: 'include',
                    headers,
                });
                console.log('[health/me] status', res.status);
                if (!res.ok) {
                    const text = await res.text().catch(() => '');
                    console.log('[health/me] body', text);
                    return;
                }
                const data = await res.json();
                const isAdmin = !!data?.is_admin;
                const isCongTy = !!data?.is_congty;
                const isChiNhanh = !!data?.is_chinhanh;
                const isUser = !!data?.is_user;
                setRole({ isAdmin, isCongTy, isChiNhanh, isUser });
                // For non-CongTy, lock UI branch to backend's active_branch
                if (!(isCongTy || isAdmin) && (data?.active_branch === 'CN1' || data?.active_branch === 'CN2')) {
                    setBranch(data.active_branch as BranchCode);
                    try { reactLocalStorage.set('activeBranch', data.active_branch); } catch (_) {}
                }
            } catch (_) {}
        };
        loadMe();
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
                                <Tab label="Báo cáo" value="reports" />
                            </Tabs>
                            {(role.isCongTy || role.isAdmin || role.isUser) ? (
                                <BranchSelector branch={branch} onChange={async (b) => {
                                    setBranch(b);
                                    try { reactLocalStorage.set('activeBranch', b); } catch (_) {}
                                    // Only CongTy/Admin can POST set-branch to backend
                                    if (role.isCongTy || role.isAdmin) {
                                        try {
                                            const postUrl = 'http://localhost:8000/api/qlvt/health/set-branch/';
                                            console.log('[health/set-branch] POST', postUrl, { branch: b });
                                            const accessToken = reactLocalStorage.get('accessToken');
                                            const resp = await fetch(postUrl, {
                                                method: 'POST',
                                                credentials: 'include',
                                                headers: {
                                                    'Content-Type': 'application/json',
                                                    ...(typeof accessToken === 'string' && accessToken ? { 'Authorization': `Bearer ${accessToken}` } : {}),
                                                },
                                                body: JSON.stringify({ branch: b }),
                                            });
                                            console.log('[health/set-branch] status', resp.status);
                                            if (!resp.ok) {
                                                const text = await resp.text().catch(() => '');
                                                console.log('[health/set-branch] body', text);
                                            }
                                        } catch (e) {
                                            console.log('[health/set-branch] error', e);
                                        }
                                    }
                                }} />
                            ) : (
                                <Typography variant="body2" sx={{ px: 2 }}>Chi nhánh: {branch}</Typography>
                            )}
                        </Stack>
                    </Paper>

                    {/* Placeholders for future implementations */}
                    {tab === 'employees' && (
                        <Employees branch={branch} readOnly={role.isCongTy && !role.isAdmin} canCreateDelete={!role.isUser} />
                    )}

                    {tab === 'materials' && (
                        <Materials readOnly={role.isCongTy && !role.isAdmin} canCreateDelete={!role.isUser} />
                    )}

                    {tab === 'warehouses' && (
                        <Warehouses branch={branch} readOnly={role.isCongTy && !role.isAdmin} canCreateDelete={!role.isUser} />
                    )}

                    {tab === 'orders' && (
                        <Orders branch={branch} readOnly={role.isCongTy && !role.isAdmin} canCreateDelete={!role.isUser} />
                    )}

                    {tab === 'receipts-in' && (
                        <ReceiptsIn branch={branch} readOnly={role.isCongTy && !role.isAdmin} canCreateDelete={!role.isUser} />
                    )}

                    {tab === 'receipts-out' && (
                        <ReceiptsOut branch={branch} readOnly={role.isCongTy && !role.isAdmin} canCreateDelete={!role.isUser} />
                    )}

                    {tab === 'reports' && (
                        <Reports branch={branch} canPickBranch={role.isCongTy || role.isAdmin} />
                    )}
                </Container>
            </Box>

            <FooterPage />
        </>
    );
};

export default HomePage;
