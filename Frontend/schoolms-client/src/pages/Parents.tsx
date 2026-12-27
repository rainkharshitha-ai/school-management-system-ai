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
import { useAuth } from '../AuthContext';
import { parents as initialParents } from '../mockData';
import type { Parent } from '../mockData';

const emptyForm = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    children: '',
};

export default function Parents() {
    const { user } = useAuth();
    const [list, setList] = useState<Parent[]>(initialParents);
    const [search, setSearch] = useState('');
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);

    const set =
        (key: keyof typeof emptyForm) =>
            (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
                setForm({ ...form, [key]: e.target.value });

    const term = search.trim().toLowerCase();
    const visible = list.filter(
        (p) =>
            term === '' ||
            p.firstName.toLowerCase().includes(term) ||
            p.lastName.toLowerCase().includes(term) ||
            p.phone.includes(term)
    );

    const handleSave = () => {
        if (!form.firstName.trim()) return;
        setList([...list, { id: String(Date.now()), ...form }]);
        setForm(emptyForm);
        setOpen(false);
    };

    return (
        <>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2, gap: 2 }}>
                <Typography variant="h5" sx={{ flexGrow: 1 }}>
                    Parents
                </Typography>
                <TextField
                    size="small"
                    label="Search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                {user?.role === 'Admin' && (
                    <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
                        Add Parent
                    </Button>
                )}
            </Box>

            <TableContainer component={Paper}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>Name</TableCell>
                            <TableCell>Email</TableCell>
                            <TableCell>Phone</TableCell>
                            <TableCell>Children</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {visible.map((p) => (
                            <TableRow key={p.id}>
                                <TableCell>
                                    {p.firstName} {p.lastName}
                                </TableCell>
                                <TableCell>{p.email}</TableCell>
                                <TableCell>{p.phone}</TableCell>
                                <TableCell>{p.children}</TableCell>
                            </TableRow>
                        ))}
                        {visible.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={4}>No parents found.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
                <DialogTitle>Add Parent</DialogTitle>
                <DialogContent>
                    <TextField label="First name" fullWidth margin="dense" value={form.firstName} onChange={set('firstName')} />
                    <TextField label="Last name" fullWidth margin="dense" value={form.lastName} onChange={set('lastName')} />
                    <TextField label="Email" fullWidth margin="dense" value={form.email} onChange={set('email')} />
                    <TextField label="Phone" fullWidth margin="dense" value={form.phone} onChange={set('phone')} />
                    <TextField label="Children" fullWidth margin="dense" value={form.children} onChange={set('children')} />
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