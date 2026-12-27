
import { useEffect, useState } from 'react';
import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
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
    Typography,
} from '@mui/material';
import api from '../api';

interface HomeworkItem {
    id: string;
    classId: string;
    className: string;
    subjectId: string;
    title: string;
    dueDate: string;
    maxMarks: number;
    totalStudents: number;
    submitted: number;
    graded: number;
}

interface SchoolClass {
    id: string;
    name: string;
    section: string;
}

interface Subject {
    id: string;
    name: string;
}

interface StudentHomework {
    studentId: string;
    studentName: string;
    status: string;
    submittedOn: string | null;
    text: string;
    marks: number | null;
    feedback: string;
}

interface HomeworkDetail {
    id: string;
    className: string;
    title: string;
    description: string;
    dueDate: string;
    maxMarks: number;
    students: StudentHomework[];
}

interface PagedResult<T> {
    items: T[];
    totalCount: number;
}

const emptyForm = {
    classId: '',
    subjectId: '',
    title: '',
    description: '',
    dueDate: '',
    maxMarks: '10',
};

export default function Homework() {
    const [homework, setHomework] = useState<HomeworkItem[]>([]);
    const [classes, setClasses] = useState<SchoolClass[]>([]);
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const [openCreate, setOpenCreate] = useState(false);
    const [openDetail, setOpenDetail] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [selectedHomework, setSelectedHomework] =
        useState<HomeworkDetail | null>(null);

    const [gradeStudent, setGradeStudent] =
        useState<StudentHomework | null>(null);
    const [gradeMarks, setGradeMarks] = useState('');
    const [gradeFeedback, setGradeFeedback] = useState('');

    const loadData = async () => {
        setLoading(true);
        setError('');

        try {
            const [homeworkResponse, classResponse, subjectResponse] =
                await Promise.all([
                    api.get<PagedResult<HomeworkItem>>('/Homework', {
                        params: { page: 1, pageSize: 100 },
                    }),
                    api.get<PagedResult<SchoolClass>>('/Classes', {
                        params: { page: 1, pageSize: 100 },
                    }),
                    api.get<PagedResult<Subject>>('/Subjects', {
                        params: { page: 1, pageSize: 100 },
                    }),
                ]);

            setHomework(homeworkResponse.data.items ?? []);
            setClasses(classResponse.data.items ?? []);
            setSubjects(subjectResponse.data.items ?? []);
        } catch (err: any) {
            setError(
                err.response?.data?.message ||
                'Unable to load homework information.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const subjectName = (id: string) => {
        return subjects.find((subject) => subject.id === id)?.name ||
            'Not assigned';
    };

    const createHomework = async () => {
        if (
            !form.classId ||
            !form.title.trim() ||
            !form.dueDate ||
            !form.maxMarks
        ) {
            setMessage('Please fill all required fields.');
            return;
        }

        setSaving(true);

        try {
            await api.post('/Homework', {
                classId: form.classId,
                subjectId: form.subjectId || null,
                title: form.title,
                description: form.description,
                dueDate: form.dueDate,
                maxMarks: Number(form.maxMarks),
            });

            setOpenCreate(false);
            setForm(emptyForm);
            setMessage('Homework assigned successfully.');
            await loadData();
        } catch (err: any) {
            setMessage(
                err.response?.data?.message ||
                'Unable to assign homework.'
            );
        } finally {
            setSaving(false);
        }
    };

    const openHomeworkDetail = async (id: string) => {
        try {
            const response = await api.get<HomeworkDetail>(
                `/Homework/${id}`
            );

            setSelectedHomework(response.data);
            setOpenDetail(true);
        } catch (err: any) {
            setMessage(
                err.response?.data?.message ||
                'Unable to load homework details.'
            );
        }
    };

    const openGradeDialog = (student: StudentHomework) => {
        setGradeStudent(student);
        setGradeMarks(
            student.marks !== null ? String(student.marks) : ''
        );
        setGradeFeedback(student.feedback || '');
    };

    const saveGrade = async () => {
        if (!selectedHomework || !gradeStudent || !gradeMarks.trim()) {
            setMessage('Please enter marks.');
            return;
        }

        const marks = Number(gradeMarks);

        if (
            !Number.isFinite(marks) ||
            marks < 0 ||
            marks > selectedHomework.maxMarks
        ) {
            setMessage(
                `Marks must be between 0 and ${selectedHomework.maxMarks}.`
            );
            return;
        }

        setSaving(true);

        try {
            await api.post(
                `/Homework/${selectedHomework.id}/grade`,
                {
                    studentId: gradeStudent.studentId,
                    marks,
                    feedback: gradeFeedback,
                }
            );

            setGradeStudent(null);
            setMessage('Homework graded successfully.');

            await openHomeworkDetail(selectedHomework.id);
            await loadData();
        } catch (err: any) {
            setMessage(
                err.response?.data?.message ||
                'Unable to save grade.'
            );
        } finally {
            setSaving(false);
        }
    };

    const deleteHomework = async (item: HomeworkItem) => {
        if (!window.confirm(`Delete homework "${item.title}"?`)) return;

        try {
            await api.delete(`/Homework/${item.id}`);
            setMessage('Homework deleted successfully.');
            await loadData();
        } catch (err: any) {
            setMessage(
                err.response?.data?.message ||
                'Unable to delete homework.'
            );
        }
    };

    const statusColor = (status: string) => {
        switch (status.toLowerCase()) {
            case 'graded':
                return 'success';
            case 'late':
                return 'error';
            case 'submitted':
                return 'info';
            default:
                return 'warning';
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
        <Box>
            <Box sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                mb: 3,
                gap: 2,
                flexWrap: 'wrap'
            }}>
                <Typography variant="h5" fontWeight="bold">
                    Homework Management
                </Typography>

                <Button
                    variant="contained"
                    onClick={() => setOpenCreate(true)}
                >
                    Assign Homework
                </Button>
            </Box>

            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                    <Button onClick={loadData}>Retry</Button>
                </Alert>
            )}

            <TableContainer component={Paper}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>Title</TableCell>
                            <TableCell>Class</TableCell>
                            <TableCell>Subject</TableCell>
                            <TableCell>Due Date</TableCell>
                            <TableCell>Max Marks</TableCell>
                            <TableCell>Students</TableCell>
                            <TableCell>Submitted</TableCell>
                            <TableCell>Graded</TableCell>
                            <TableCell>Actions</TableCell>
                        </TableRow>
                    </TableHead>

                    <TableBody>
                        {homework.map((item) => (
                            <TableRow key={item.id}>
                                <TableCell>{item.title}</TableCell>
                                <TableCell>{item.className}</TableCell>
                                <TableCell>
                                    {subjectName(item.subjectId)}
                                </TableCell>
                                <TableCell>
                                    {new Date(item.dueDate).toLocaleDateString()}
                                </TableCell>
                                <TableCell>{item.maxMarks}</TableCell>
                                <TableCell>{item.totalStudents}</TableCell>
                                <TableCell>{item.submitted}</TableCell>
                                <TableCell>{item.graded}</TableCell>
                                <TableCell>
                                    <Button
                                        size="small"
                                        onClick={() => openHomeworkDetail(item.id)}
                                    >
                                        Details
                                    </Button>

                                    <Button
                                        size="small"
                                        color="error"
                                        onClick={() => deleteHomework(item)}
                                    >
                                        Delete
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}

                        {homework.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={9} align="center">
                                    No homework assignments found.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            <Dialog
                open={openCreate}
                onClose={() => setOpenCreate(false)}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle>Assign Homework</DialogTitle>

                <DialogContent>
                    <TextField
                        label="Homework Title"
                        fullWidth
                        margin="normal"
                        value={form.title}
                        onChange={(e) => setForm({
                            ...form,
                            title: e.target.value
                        })}
                    />

                    <TextField
                        select
                        label="Class"
                        fullWidth
                        margin="normal"
                        value={form.classId}
                        onChange={(e) => setForm({
                            ...form,
                            classId: e.target.value
                        })}
                    >
                        {classes.map((cls) => (
                            <MenuItem key={cls.id} value={cls.id}>
                                {cls.name} - {cls.section}
                            </MenuItem>
                        ))}
                    </TextField>

                    <TextField
                        select
                        label="Subject"
                        fullWidth
                        margin="normal"
                        value={form.subjectId}
                        onChange={(e) => setForm({
                            ...form,
                            subjectId: e.target.value
                        })}
                    >
                        <MenuItem value="">No subject</MenuItem>

                        {subjects.map((subject) => (
                            <MenuItem key={subject.id} value={subject.id}>
                                {subject.name}
                            </MenuItem>
                        ))}
                    </TextField>

                    <TextField
                        label="Description"
                        multiline
                        rows={3}
                        fullWidth
                        margin="normal"
                        value={form.description}
                        onChange={(e) => setForm({
                            ...form,
                            description: e.target.value
                        })}
                    />

                    <TextField
                        label="Due Date"
                        type="date"
                        fullWidth
                        margin="normal"
                        slotProps={{ inputLabel: { shrink: true } }}
                        value={form.dueDate}
                        onChange={(e) => setForm({
                            ...form,
                            dueDate: e.target.value
                        })}
                    />

                    <TextField
                        label="Maximum Marks"
                        type="number"
                        fullWidth
                        margin="normal"
                        value={form.maxMarks}
                        onChange={(e) => setForm({
                            ...form,
                            maxMarks: e.target.value
                        })}
                    />
                </DialogContent>

                <DialogActions>
                    <Button onClick={() => setOpenCreate(false)}>
                        Close
                    </Button>

                    <Button
                        variant="contained"
                        onClick={createHomework}
                        disabled={saving || classes.length === 0}
                    >
                        {saving ? 'Saving...' : 'Assign Homework'}
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog
                open={openDetail}
                onClose={() => setOpenDetail(false)}
                fullWidth
                maxWidth="lg"
            >
                <DialogTitle>
                    Homework Details – {selectedHomework?.title}
                </DialogTitle>

                <DialogContent>
                    {selectedHomework && (
                        <Box sx={{ mb: 2 }}>
                            <Typography>
                                Class: {selectedHomework.className}
                            </Typography>
                            <Typography>
                                Due Date: {new Date(
                                    selectedHomework.dueDate
                                ).toLocaleDateString()}
                            </Typography>
                            <Typography>
                                Maximum Marks: {selectedHomework.maxMarks}
                            </Typography>
                            <Typography>
                                Description: {selectedHomework.description || 'No description'}
                            </Typography>
                        </Box>
                    )}

                    <TableContainer>
                        <Table>
                            <TableHead>
                                <TableRow>
                                    <TableCell>Student</TableCell>
                                    <TableCell>Status</TableCell>
                                    <TableCell>Submitted On</TableCell>
                                    <TableCell>Submission</TableCell>
                                    <TableCell>Marks</TableCell>
                                    <TableCell>Feedback</TableCell>
                                    <TableCell>Action</TableCell>
                                </TableRow>
                            </TableHead>

                            <TableBody>
                                {selectedHomework?.students.map((student) => (
                                    <TableRow key={student.studentId}>
                                        <TableCell>
                                            {student.studentName}
                                        </TableCell>

                                        <TableCell>
                                            <Chip
                                                label={student.status}
                                                color={statusColor(student.status)}
                                                size="small"
                                            />
                                        </TableCell>

                                        <TableCell>
                                            {student.submittedOn
                                                ? new Date(
                                                    student.submittedOn
                                                ).toLocaleDateString()
                                                : '-'}
                                        </TableCell>

                                        <TableCell>
                                            {student.text || '-'}
                                        </TableCell>

                                        <TableCell>
                                            {student.marks ?? '-'}
                                        </TableCell>

                                        <TableCell>
                                            {student.feedback || '-'}
                                        </TableCell>

                                        <TableCell>
                                            {student.status !== 'NotSubmitted' && (
                                                <Button
                                                    size="small"
                                                    onClick={() => openGradeDialog(student)}
                                                >
                                                    Grade
                                                </Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}

                                {selectedHomework?.students.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={7} align="center">
                                            No students found.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </DialogContent>

                <DialogActions>
                    <Button onClick={() => setOpenDetail(false)}>
                        Close
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog
                open={Boolean(gradeStudent)}
                onClose={() => setGradeStudent(null)}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle>
                    Grade Homework – {gradeStudent?.studentName}
                </DialogTitle>

                <DialogContent>
                    <TextField
                        label="Marks"
                        type="number"
                        fullWidth
                        margin="normal"
                        value={gradeMarks}
                        inputProps={{
                            min: 0,
                            max: selectedHomework?.maxMarks
                        }}
                        onChange={(e) => setGradeMarks(e.target.value)}
                    />

                    <TextField
                        label="Feedback"
                        fullWidth
                        multiline
                        rows={3}
                        margin="normal"
                        value={gradeFeedback}
                        onChange={(e) => setGradeFeedback(e.target.value)}
                    />
                </DialogContent>

                <DialogActions>
                    <Button onClick={() => setGradeStudent(null)}>
                        Close
                    </Button>

                    <Button
                        variant="contained"
                        onClick={saveGrade}
                        disabled={saving}
                    >
                        {saving ? 'Saving...' : 'Save Grade'}
                    </Button>
                </DialogActions>
            </Dialog>

            <Snackbar
                open={Boolean(message)}
                autoHideDuration={4000}
                onClose={() => setMessage('')}
            >
                <Alert severity="info" onClose={() => setMessage('')}>
                    {message}
                </Alert>
            </Snackbar>
        </Box>
    );
}
