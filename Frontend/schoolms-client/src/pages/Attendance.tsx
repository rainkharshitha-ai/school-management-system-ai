import { useState } from 'react';
import {
    Alert,
    Box,
    Button,
    MenuItem,
    Paper,
    Snackbar,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
} from '@mui/material';
import { classes, students } from '../mockData';

type Status = 'Present' | 'Absent' | 'Late';

export default function Attendance() {
    const [classId, setClassId] = useState(classes[0]?.id ?? '');
    const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
    const [marks, setMarks] = useState<Record<string, Status>>({});
    const [saved, setSaved] = useState(false);

    const list = students.filter((s) => s.classId === classId);
    const statusOf = (id: string): Status => marks[id] ?? 'Present';

    const present = list.filter((s) => statusOf(s.id) === 'Present').length;
    const absent = list.filter((s) => statusOf(s.id) === 'Absent').length;
    const late = list.filter((s) => statusOf(s.id) === 'Late').length;

    return (
        <>
            <Typography variant="h5" gutterBottom>
                Attendance
            </Typography>

            <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
                <TextField
                    select
                    size="small"
                    label="Class"
                    value={classId}
                    onChange={(e) => setClassId(e.target.value)}
                    sx={{ minWidth: 180 }}
                >
                    {classes.map((c) => (
                        <MenuItem key={c.id} value={c.id}>
                            {c.name} - {c.section}
                        </MenuItem>
                    ))}
                </TextField>
                <TextField
                    size="small"
                    label="Date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                />
            </Box>

            <TableContainer component={Paper}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>Admission No</TableCell>
                            <TableCell>Student</TableCell>
                            <TableCell>Status</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {list.map((s) => (
                            <TableRow key={s.id}>
                                <TableCell>{s.admissionNumber}</TableCell>
                                <TableCell>
                                    {s.firstName} {s.lastName}
                                </TableCell>
                                <TableCell>
                                    <ToggleButtonGroup
                                        size="small"
                                        exclusive
                                        value={statusOf(s.id)}
                                        onChange={(_, value: Status | null) => {
                                            if (value) setMarks({ ...marks, [s.id]: value });
                                        }}
                                    >
                                        <ToggleButton value="Present" color="success">
                                            Present
                                        </ToggleButton>
                                        <ToggleButton value="Absent" color="error">
                                            Absent
                                        </ToggleButton>
                                        <ToggleButton value="Late" color="warning">
                                            Late
                                        </ToggleButton>
                                    </ToggleButtonGroup>
                                </TableCell>
                            </TableRow>
                        ))}
                        {list.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={3}>No students in this class.</TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mt: 2 }}>
                <Typography>Present: {present}</Typography>
                <Typography>Absent: {absent}</Typography>
                <Typography>Late: {late}</Typography>
                <Button
                    variant="contained"
                    sx={{ ml: 'auto' }}
                    disabled={list.length === 0}
                    onClick={() => setSaved(true)}
                >
                    Save Attendance
                </Button>
            </Box>

            <Snackbar open={saved} autoHideDuration={3000} onClose={() => setSaved(false)}>
                <Alert severity="success" onClose={() => setSaved(false)}>
                    Attendance saved (demo only)
                </Alert>
            </Snackbar>
        </>
    );
}