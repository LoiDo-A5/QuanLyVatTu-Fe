import React, { useEffect, useState } from 'react';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { Avatar, Box, Chip, Divider, IconButton, Menu, MenuItem, Stack, Tooltip } from '@mui/material';
import Image from 'next/image';
import Logo from "../../images/logo.png";
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../redux/reducer/authSlice';
import { useRouter } from 'next/router';
import Routes from '../../utils/Route';
import useStyles from './styles';
import { RootState } from '@/utils/types';

const HeaderPage: React.FC = () => {
  const classes = useStyles();
  const dispatch = useDispatch();
  const router = useRouter();
  const user = useSelector((state: RootState) => state.auth.account.user);


  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [isClient, setIsClient] = useState(false);
  const [roleInfo, setRoleInfo] = useState<{ groups: string[]; active_branch?: string; is_admin?: boolean; is_congty?: boolean; is_chinhanh?: boolean; is_user?: boolean }>({ groups: [] });

  const open = Boolean(anchorEl);

  const handleLogOut = () => {
    setAnchorEl(null);
    dispatch(logout());
    router.push(Routes.Login);
  };

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const goHome = () => {
    router.push(Routes.Home);
  }

  useEffect(() => {
    setIsClient(true);
    // Load role/group/branch info for the account menu
    const loadMe = async () => {
      try {
        const url = 'http://localhost:8000/api/qlvt/health/me/';
        const headers: Record<string, string> = { 'Accept': 'application/json' };
        try {
          if (typeof window !== 'undefined') {
            const accessToken = localStorage.getItem('accessToken') || '';
            if (accessToken) headers['Authorization'] = `Bearer ${accessToken}`;
          }
        } catch (_) {}
        const res = await fetch(url, { method: 'GET', credentials: 'include', headers });
        if (!res.ok) return;
        const data = await res.json();
        setRoleInfo({
          groups: Array.isArray(data?.groups) ? data.groups : [],
          active_branch: data?.active_branch,
          is_admin: !!data?.is_admin,
          is_congty: !!data?.is_congty,
          is_chinhanh: !!data?.is_chinhanh,
          is_user: !!data?.is_user,
        });
      } catch (_) {}
    };
    loadMe();
  }, []);



  return (
    <div className={classes.containerHeader}>
      <AppBar position="fixed">
        <Toolbar>
          <Typography
            variant="h6"
            component="div"
            sx={{
              flexGrow: 1,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <Image
              onClick={goHome}
              src={Logo}
              alt=""
              className={classes.logoChatRoom}
              style={{ marginRight: '20px' }}
            />
          </Typography>



          <div>
            <Box>
              <Tooltip title={'Account setting'}>
                <IconButton
                  onClick={handleClick}
                  size="small"
                  sx={{ ml: 2 }}
                >
                  <Avatar
                    className={classes.avatarProfile}
                    src={isClient ? user?.avatar : undefined}
                  />
                </IconButton>
              </Tooltip>
            </Box>

            <Menu
              anchorEl={anchorEl}
              id="account-menu"
              open={open}
              onClose={handleClose}
              onClick={handleClose}
              classes={{
                paper: classes.menuPaper,
              }}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
              <div className={classes.wrapItemMenuProfile}>
                <div>
                  <Avatar
                    className={classes.avatarProfile}
                    src={isClient ? user?.avatar : undefined}
                  />
                  <div>
                    <div className={classes.textUserName}>{user?.username || 'User'}</div>
                    <div className={classes.textEmail}>{user?.email}</div>
                  </div>
                </div>
              </div>

              <Divider />

              {/* Role info: groups and active branch */}
              <Box sx={{ px: 2, py: 1 }}>
                <Stack spacing={1}>
                  <Box sx={{ fontSize: 12, color: 'text.secondary' }}>Nhóm quyền</Box>
                  <Stack direction="row" spacing={1} flexWrap="wrap">
                    {(roleInfo.groups && roleInfo.groups.length > 0) ? (
                      roleInfo.groups.map((g) => (
                        <Chip key={g} size="small" label={g} />
                      ))
                    ) : (
                      <Chip size="small" label="ADMIN" />
                    )}
                  </Stack>
                  {/* <Box sx={{ fontSize: 12, color: 'text.secondary', mt: 1 }}>Chi nhánh đang hoạt động</Box>
                  <Chip size="small" color="primary" label={roleInfo.active_branch || 'N/A'} /> */}
                </Stack>
              </Box>


              <MenuItem onClick={handleLogOut}>{'Đăng xuất'}</MenuItem>
            </Menu>

          </div>
        </Toolbar>
      </AppBar>
    </div>
  );
};

export default HeaderPage;
