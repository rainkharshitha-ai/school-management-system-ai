import { useState } from 'react';
import type { ChangeEvent } from 'react';
import {
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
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
import { teachers as initialTeachers } from '../mockData';
import type { Teacher } from '../mockData';

const emptyForm = {
    employeeNumber: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    subjects: '',
};

export default function Teachers() {
    const [list, setList] = useState<Teacher[]>(initialTeachers);
    const [search, setSearch] = useState('');
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);

    const set =
        (key: keyof typeof emptyForm) =>
            (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
                setForm({ ...form, [key]: e.target.value });

    const term = search.trim().toLowerCase();
    const visible = list.filter(
        (t) =>
            term === '' ||
            t.firstName.toLowerCase().includes(term) ||
            t.lastName.toLowerCase().includes(term) ||
            t.employeeNumber.toLowerCase().includes(term)
    );

    const handleSave = () => {
        if (!form.firstName.trim() || !form.employeeNumber.trim()) return;
        setList([...list, { id: String(Date.now()), ...form }]);
        setForm(emptyForm);
        setOpen(false);
    };

    return (
        <>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, gap: 2 }}>
                <Typography variant="h5" sx={{ flexGrow: 1 }}>
                    Teachers
                </Typography>
                <TextField
                    size="small"
                    label="Search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
                    Add Teacher
                </Button>
            </Box>

            <TableContainer component={Paper}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>Employee No</TableCell>
                            <TableCell>Name</TableCell>
                            <TableCell>Email</TableCell>
                            <TableCell>Phone</TableCell>
                            <TableCell>Subjects</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {visible.map((t) => (
                            <TableRow key={t.id}>
                                <TableCell>{t.employeeNumber}</TableCell>
                                <TableCell>
                                    {t.firstName} {t.lastName}
                                </TableCell>
                                <TableCell>{t.email}</TableCell>
                                <TableCell>{t.phone}</TableCell>
                                <TableCell>{t.subjects}</TableCell>
                            </TableRow>
                        ))}
                        {visible.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={5}>No teachers found.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
                <DialogTitle>Add Teacher</DialogTitle>
                <DialogContent>
                    <TextField label="Employee number" fullWidth margin="dense" value={form.employeeNumber} onChange={set('employeeNumber')} />
                    <TextField label="First name" fullWidth margin="dense" value={form.firstName} onChange={set('firstName')} />
                    <TextField label="Last name" fullWidth margin="dense" value={form.lastName} onChange={set('lastName')} />
                    <TextField label="Email" fullWidth margin="dense" value={form.email} onChange={set('email')} />
                    <TextField label="Phone" fullWidth margin="dense" value={form.phone} onChange={set('phone')} />
                    <TextField label="Subjects (comma separated)" fullWidth margin="dense" value={form.subjects} onChange={set('subjects')} />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpen(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleSave}>
                        Save
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}