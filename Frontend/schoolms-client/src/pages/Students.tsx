import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    MenuItem,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { useAuth } from '../AuthContext';
import api from '../api';

interface SchoolClass {
    id: string;
    name: string;
    section: string;
}

interface Student {
    id: string;
    admissionNumber: string;
    firstName: string;
    lastName: string;
    classId?: string;
    className?: string;
    section?: string;
}

interface PagedResult<T> {
    items: T[];
    totalCount: number;
}

const emptyForm = {
    admissionNumber: '',
    firstName: '',
    lastName: '',
    classId: '',
};

export default function Students() {
    const { user } = useAuth();
    const [list, setList] = useState<Student[]>([]);
    const [classes, setClasses] = useState<SchoolClass[]>([]);
    const [search, setSearch] = useState('');
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const loadData = async () => {
        setLoading(true);
        setError('');
        try {
            const [studentRes, classRes] = await Promise.all([
                api.get<PagedResult<Student>>('/Students', {
                    params: { page: 1, pageSize: 100 },
                }),
                api.get<PagedResult<SchoolClass>>('/Classes', {
                    params: { page: 1, pageSize: 100 },
                }),
            ]);
            setList(studentRes.data.items ?? []);
            setClasses(classRes.data.items ?? []);
        } catch (err: any) {
            setError(err.response?.data?.message || 'Unable to load students.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const set =
        (key: keyof typeof emptyForm) =>
            (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
                setForm({ ...form, [key]: e.target.value });

    const term = search.trim().toLowerCase();
    const visible = list.filter(
        (s) =>
            term === '' ||
            s.firstName.toLowerCase().includes(term) ||
            s.lastName.toLowerCase().includes(term) ||
            s.admissionNumber.toLowerCase().includes(term)
    );

    const getClassDisplay = (s: Student) => {
        if (s.className) {
            return s.section ? `${s.className} - ${s.section}` : s.className;
        }
        const found = classes.find((c) => c.id === s.classId);
        return found ? `${found.name} - ${found.section}` : '-';
    };

    const handleSave = async () => {
        if (!form.firstName.trim() || !form.admissionNumber.trim()) return;
        setSaving(true);
        try {
            const selectedClass = classes.find((c) => c.id === form.classId);
            await api.post('/Students', {
                admissionNumber: form.admissionNumber.trim(),
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                classId: form.classId || null,
                className: selectedClass?.name || '',
                section: selectedClass?.section || '',
            });
            setForm(emptyForm);
            setOpen(false);
            await loadData();
        } catch (err: any) {
            setError(err.response?.data?.message || 'Unable to save student.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, gap: 2 }}>
                <Typography variant="h5" sx={{ flexGrow: 1 }}>
                    Students
                </Typography>
                <TextField
                    size="small"
                    label="Search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                {user?.role === 'Admin' && (
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
                        Add Student
                    </Button>
                )}
            </Box>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                </Alert>
            )}

            <TableContainer component={Paper}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>Admission No</TableCell>
                            <TableCell>First name</TableCell>
                            <TableCell>Last name</TableCell>
                            <TableCell>Class</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {visible.map((s) => (
                            <TableRow key={s.id}>
                                <TableCell>{s.admissionNumber}</TableCell>
                                <TableCell>{s.firstName}</TableCell>
                                <TableCell>{s.lastName}</TableCell>
                                <TableCell>{getClassDisplay(s)}</TableCell>
                            </TableRow>
                        ))}
                        {visible.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={4}>No students found.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
                <DialogTitle>Add Student</DialogTitle>
                <DialogContent>
                    <TextField
                        label="Admission number"
                        fullWidth
                        margin="dense"
                        value={form.admissionNumber}
                        onChange={set('admissionNumber')}
                    />
                    <TextField
                        label="First name"
                        fullWidth
                        margin="dense"
                        value={form.firstName}
                        onChange={set('firstName')}
                    />
                    <TextField
                        label="Last name"
                        fullWidth
                        margin="dense"
                        value={form.lastName}
                        onChange={set('lastName')}
                    />
                    <TextField
                        select
                        label="Class"
                        fullWidth
                        margin="dense"
                        value={form.classId}
                        onChange={set('classId')}
                    >
                        <MenuItem value="">No class</MenuItem>
                        {classes.map((c) => (
                            <MenuItem key={c.id} value={c.id}>
                                {c.name} - {c.section}
                            </MenuItem>
                        ))}
                    </TextField>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpen(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleSave} disabled={saving}>
                        {saving ? 'Saving...' : 'Save'}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
