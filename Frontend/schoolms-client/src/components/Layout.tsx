import PaymentsIcon from '@mui/icons-material/Payments';
import QuizIcon from '@mui/icons-material/Quiz';
import AssignmentIcon from '@mui/icons-material/Assignment';
import ChatIcon from '@mui/icons-material/Chat';
import type { ReactElement } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
    AppBar,
    Box,
    Button,
    Drawer,
    List,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Toolbar,
    Typography,
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PeopleIcon from '@mui/icons-material/People';
import SchoolIcon from '@mui/icons-material/School';
import FamilyRestroomIcon from '@mui/icons-material/FamilyRestroom';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import LogoutIcon from '@mui/icons-material/Logout';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { useAuth } from '../AuthContext';

interface NavItem {
    label: string;
    path: string;
    icon: ReactElement;
    roles: string[];
}

const items: NavItem[] = [
    { label: 'Dashboard', path: '/', icon: <DashboardIcon />, roles: ['Admin', 'Principal', 'Teacher', 'Accountant', 'Student', 'Parent'] },
    { label: 'Students', path: '/students', icon: <PeopleIcon />, roles: ['Admin', 'Principal', 'Teacher'] },
    { label: 'Teachers', path: '/teachers', icon: <SchoolIcon />, roles: ['Admin', 'Principal'] },
    { label: 'Parents', path: '/parents', icon: <FamilyRestroomIcon />, roles: ['Admin', 'Principal', 'Teacher'] },
    { label: 'Attendance', path: '/attendance', icon: <EventAvailableIcon />, roles: ['Admin', 'Principal', 'Teacher'] },
    { label: 'Fees', path: '/fees', icon: <PaymentsIcon />, roles: ['Admin', 'Principal', 'Accountant', 'Parent', 'Student'] },
    { label: 'Exams', path: '/exams', icon: <QuizIcon />, roles: ['Admin', 'Principal', 'Teacher', 'Student', 'Parent'] },
    { label: 'Homework', path: '/homework', icon: <AssignmentIcon />, roles: ['Admin', 'Principal', 'Teacher', 'Student', 'Parent'] },
    { label: 'AI Assistant', path: '/ai', icon: <AutoAwesomeIcon />, roles: ['Admin', 'Principal', 'Teacher'] },
    { label: 'Policy Chatbot', path: '/policy-chat', icon: <ChatIcon />, roles: ['Admin', 'Principal', 'Teacher', 'Accountant', 'Student', 'Parent'] },
];

const drawerWidth = 240;

export default function Layout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <Box sx={{ display: 'flex' }}>
            <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
                <Toolbar>
                    <Typography variant="h6" sx={{ flexGrow: 1 }}>
                        School Management System
                    </Typography>
                    <Typography sx={{ mr: 2 }}>
                        {user?.fullName} ({user?.role})
                    </Typography>
                    <Button color="inherit" startIcon={<LogoutIcon />} onClick={handleLogout}>
                        Logout
                    </Button>
                </Toolbar>
            </AppBar>

            <Drawer
                variant="permanent"
                sx={{
                    width: drawerWidth,
                    flexShrink: 0,
                    '& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box' },
                }}
            >
                <Toolbar />
                <List>
                    {items
                        .filter((item) => user && item.roles.includes(user.role))
                        .map((item) => (
                            <ListItemButton
                                key={item.path}
                                selected={location.pathname === item.path}
                                onClick={() => navigate(item.path)}
                            >
                                <ListItemIcon>{item.icon}</ListItemIcon>
                                <ListItemText primary={item.label} />
                            </ListItemButton>
                        ))}
                </List>
            </Drawer>

            <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
                <Toolbar />
                <Outlet />
            </Box>
        </Box>
    );
}
