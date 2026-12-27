
import { useEffect, useState } from 'react';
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

interface Exam {
    id: string;
    name: string;
    classId: string;
    subjectId: string;
    date: string;
    maxMarks: number;
    passMarks: number;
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

interface Student {
    id: string;
    firstName: string;
    lastName: string;
    className: string;
    section: string;
}

interface Result {
    studentId: string;
    studentName: string;
    marks: number;
    maxMarks: number;
    percentage: number;
    grade: string;
    passed: boolean;
    remarks: string;
}

interface PagedResult<T> {
    items: T[];
    totalCount: number;
}

const emptyForm = {
    name: '',
    classId: '',
    subjectId: '',
    date: '',
    maxMarks: '100',
    passMarks: '35',
};

export default function Exams() {
    const [exams, setExams] = useState<Exam[]>([]);
    const [classes, setClasses] = useState<SchoolClass[]>([]);
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [students, setStudents] = useState<Student[]>([]);

    const [results, setResults] = useState<Result[]>([]);
    const [selectedExam, setSelectedExam] = useState<Exam | null>(null);

    const [openCreate, setOpenCreate] = useState(false);
    const [openResults, setOpenResults] = useState(false);

    const [form, setForm] = useState(emptyForm);

    const [marks, setMarks] = useState<Record<string, string>>({});
    const [remarks, setRemarks] = useState<Record<string, string>>({});

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    // LOAD EXAMS, CLASSES, SUBJECTS AND STUDENTS
    const loadData = async () => {
        setLoading(true);
        setError('');

        try {
            const [
                examResponse,
                classResponse,
                subjectResponse,
                studentResponse,
            ] = await Promise.all([
                api.get<PagedResult<Exam>>('/Exams', {
                    params: { page: 1, pageSize: 100 },
                }),

                api.get<PagedResult<SchoolClass>>('/Classes', {
                    params: { page: 1, pageSize: 100 },
                }),

                api.get<PagedResult<Subject>>('/Subjects', {
                    params: { page: 1, pageSize: 100 },
                }),

                api.get<PagedResult<Student>>('/Students', {
                    params: { page: 1, pageSize: 100 },
                }),
            ]);

            setExams(examResponse.data.items ?? []);
            setClasses(classResponse.data.items ?? []);
            setSubjects(subjectResponse.data.items ?? []);
            setStudents(studentResponse.data.items ?? []);

        } catch (err: any) {
            setError(
                err.response?.data?.message ||
                'Unable to load examination data.'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    // GET CLASS NAME
    const getClassName = (classId: string) => {
        const cls = classes.find(item => item.id === classId);

        return cls
            ? `${cls.name} - ${cls.section}`
            : 'Unknown';
    };

    // GET SUBJECT NAME
    const getSubjectName = (subjectId: string) => {
        return subjects.find(
            item => item.id === subjectId
        )?.name || 'Not assigned';
    };

    // CREATE EXAM
    const createExam = async () => {
        if (
            !form.name.trim() ||
            !form.classId ||
            !form.date ||
            !form.maxMarks ||
            !form.passMarks
        ) {
            setMessage('Please fill all required fields.');
            return;
        }

        const maxMarks = Number(form.maxMarks);
        const passMarks = Number(form.passMarks);

        if (
            !Number.isFinite(maxMarks) ||
            !Number.isFinite(passMarks) ||
            maxMarks <= 0 ||
            passMarks < 0 ||
            passMarks > maxMarks
        ) {
            setMessage('Please enter valid maximum and pass marks.');
            return;
        }

        setSaving(true);

        try {
            await api.post('/Exams', {
                name: form.name.trim(),
                classId: form.classId,
                subjectId: form.subjectId || null,
                date: form.date,
                maxMarks,
                passMarks,
            });

            setOpenCreate(false);
            setForm(emptyForm);

            setMessage('Exam created successfully.');

            await loadData();

        } catch (err: any) {
            setMessage(
                err.response?.data?.message ||
                'Unable to create exam.'
            );
        } finally {
            setSaving(false);
        }
    };

    // LOAD EXAM RESULTS
    const openExamResults = async (exam: Exam) => {
        setSelectedExam(exam);
        setOpenResults(true);

        setResults([]);
        setMarks({});
        setRemarks({});

        try {
            const response = await api.get<Result[]>(
                `/Exams/${exam.id}/results`
            );

            const resultData = response.data ?? [];

            setResults(resultData);

            const existingMarks: Record<string, string> = {};
            const existingRemarks: Record<string, string> = {};

            resultData.forEach(result => {
                existingMarks[result.studentId] =
                    String(result.marks);

                existingRemarks[result.studentId] =
                    result.remarks || '';
            });

            setMarks(existingMarks);
            setRemarks(existingRemarks);

        } catch (err: any) {
            setMessage(
                err.response?.data?.message ||
                'Unable to load exam results.'
            );
        }
    };

    // GET STUDENTS BELONGING TO SELECTED CLASS
    const examStudents = selectedExam
        ? students.filter(student => {
            const cls = classes.find(
                item => item.id === selectedExam.classId
            );

            return (
                cls &&
                student.className === cls.name &&
                student.section === cls.section
            );
        })
        : [];

    // SAVE STUDENT RESULTS
    const saveResults = async () => {
        if (!selectedExam) {
            return;
        }

        if (examStudents.length === 0) {
            setMessage('No students found for this exam class.');
            return;
        }

        const entries = examStudents
            .filter(student =>
                marks[student.id] !== undefined &&
                marks[student.id].trim() !== ''
            )
            .map(student => ({
                studentId: student.id,
                marks: Number(marks[student.id]),
                remarks: remarks[student.id] || '',
            }));

        if (entries.length === 0) {
            setMessage('Enter marks for at least one student.');
            return;
        }

        const invalidMarks = entries.some(entry =>
            !Number.isFinite(entry.marks) ||
            entry.marks < 0 ||
            entry.marks > selectedExam.maxMarks
        );

        if (invalidMarks) {
            setMessage(
                `Marks must be between 0 and ${selectedExam.maxMarks}.`
            );
            return;
        }

        setSaving(true);

        try {
            await api.post(
                `/Exams/${selectedExam.id}/results`,
                { entries }
            );

            const response = await api.get<Result[]>(
                `/Exams/${selectedExam.id}/results`
            );

            setResults(response.data ?? []);

            setMessage('Exam results saved successfully.');

        } catch (err: any) {
            setMessage(
                err.response?.data?.message ||
                'Unable to save exam results.'
            );
        } finally {
            setSaving(false);
        }
    };

    // DELETE EXAM (BACKEND ALLOWS ADMIN AND PRINCIPAL)
    const deleteExam = async (exam: Exam) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete ${exam.name}?`
        );

        if (!confirmed) return;

        try {
            await api.delete(`/Exams/${exam.id}`);

            setMessage('Exam deleted successfully.');

            await loadData();

        } catch (err: any) {
            setMessage(
                err.response?.data?.message ||
                'Unable to delete exam. Check your permissions.'
            );
        }
    };

    // LOADING
    if (loading) {
        return (
            <Box
                sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    mt: 8,
                }}
            >
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Box>

            {/* PAGE HEADER */}

            <Box
                sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 3,
                    gap: 2,
                    flexWrap: 'wrap',
                }}
            >
                <Typography
                    variant="h5"
                    sx={{ fontWeight: 'bold' }}
                >
                    Examination Management
                </Typography>

                <Button
                    variant="contained"
                    onClick={() => setOpenCreate(true)}
                >
                    Create Exam
                </Button>
            </Box>

            {/* ERROR MESSAGE */}

            {error && (
                <Alert
                    severity="error"
                    sx={{ mb: 2 }}
                    action={
                        <Button
                            color="inherit"
                            size="small"
                            onClick={loadData}
                        >
                            Retry
                        </Button>
                    }
                >
                    {error}
                </Alert>
            )}

            {/* EXAM TABLE */}

            <TableContainer component={Paper}>
                <Table>

                    <TableHead>
                        <TableRow>
                            <TableCell>Exam Name</TableCell>
                            <TableCell>Class</TableCell>
                            <TableCell>Subject</TableCell>
                            <TableCell>Date</TableCell>
                            <TableCell>Maximum Marks</TableCell>
                            <TableCell>Pass Marks</TableCell>
                            <TableCell>Actions</TableCell>
                        </TableRow>
                    </TableHead>

                    <TableBody>

                        {exams.map(exam => (
                            <TableRow key={exam.id}>

                                <TableCell>
                                    {exam.name}
                                </TableCell>

                                <TableCell>
                                    {getClassName(exam.classId)}
                                </TableCell>

                                <TableCell>
                                    {getSubjectName(exam.subjectId)}
                                </TableCell>

                                <TableCell>
                                    {new Date(
                                        exam.date
                                    ).toLocaleDateString()}
                                </TableCell>

                                <TableCell>
                                    {exam.maxMarks}
                                </TableCell>

                                <TableCell>
                                    {exam.passMarks}
                                </TableCell>

                                <TableCell>

                                    <Button
                                        size="small"
                                        onClick={() => openExamResults(exam)}
                                    >
                                        Results
                                    </Button>

                                    <Button
                                        size="small"
                                        color="error"
                                        onClick={() => deleteExam(exam)}
                                    >
                                        Delete
                                    </Button>

                                </TableCell>

                            </TableRow>
                        ))}

                        {exams.length === 0 && (
                            <TableRow>
                                <TableCell
                                    colSpan={7}
                                    align="center"
                                >
                                    No exams found.
                                </TableCell>
                            </TableRow>
                        )}

                    </TableBody>

                </Table>
            </TableContainer>

            {/* CREATE EXAM DIALOG */}

            <Dialog
                open={openCreate}
                onClose={() => setOpenCreate(false)}
                fullWidth
                maxWidth="sm"
            >

                <DialogTitle>
                    Create Examination
                </DialogTitle>

                <DialogContent>

                    <TextField
                        label="Exam Name"
                        fullWidth
                        margin="normal"
                        value={form.name}
                        onChange={e =>
                            setForm({
                                ...form,
                                name: e.target.value,
                            })
                        }
                    />

                    <TextField
                        select
                        label="Class"
                        fullWidth
                        margin="normal"
                        value={form.classId}
                        onChange={e =>
                            setForm({
                                ...form,
                                classId: e.target.value,
                            })
                        }
                    >

                        {classes.map(cls => (
                            <MenuItem
                                key={cls.id}
                                value={cls.id}
                            >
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
                        onChange={e =>
                            setForm({
                                ...form,
                                subjectId: e.target.value,
                            })
                        }
                    >

                        <MenuItem value="">
                            No subject
                        </MenuItem>

                        {subjects.map(subject => (
                            <MenuItem
                                key={subject.id}
                                value={subject.id}
                            >
                                {subject.name}
                            </MenuItem>
                        ))}

                    </TextField>

                    <TextField
                        label="Exam Date"
                        type="date"
                        fullWidth
                        margin="normal"
                        slotProps={{
                            inputLabel: { shrink: true },
                        }}
                        value={form.date}
                        onChange={e =>
                            setForm({
                                ...form,
                                date: e.target.value,
                            })
                        }
                    />

                    <TextField
                        label="Maximum Marks"
                        type="number"
                        fullWidth
                        margin="normal"
                        value={form.maxMarks}
                        onChange={e =>
                            setForm({
                                ...form,
                                maxMarks: e.target.value,
                            })
                        }
                    />

                    <TextField
                        label="Pass Marks"
                        type="number"
                        fullWidth
                        margin="normal"
                        value={form.passMarks}
                        onChange={e =>
                            setForm({
                                ...form,
                                passMarks: e.target.value,
                            })
                        }
                    />

                </DialogContent>

                <DialogActions>

                    <Button
                        onClick={() => setOpenCreate(false)}
                    >
                        Close
                    </Button>

                    <Button
                        variant="contained"
                        onClick={createExam}
                        disabled={saving || classes.length === 0}
                    >
                        {saving ? 'Saving...' : 'Create Exam'}
                    </Button>

                </DialogActions>

            </Dialog>

            {/* EXAM RESULTS DIALOG */}

            <Dialog
                open={openResults}
                onClose={() => setOpenResults(false)}
                fullWidth
                maxWidth="md"
            >

                <DialogTitle>
                    Exam Results - {selectedExam?.name}
                </DialogTitle>

                <DialogContent>

                    {examStudents.length === 0 ? (

                        <Alert severity="info" sx={{ mt: 2 }}>
                            No students found for this exam class.
                        </Alert>

                    ) : (

                        <TableContainer>
                            <Table>

                                <TableHead>
                                    <TableRow>
                                        <TableCell>Student Name</TableCell>
                                        <TableCell>Marks</TableCell>
                                        <TableCell>Remarks</TableCell>
                                        <TableCell>Saved Result</TableCell>
                                    </TableRow>
                                </TableHead>

                                <TableBody>

                                    {examStudents.map(student => {

                                        const result = results.find(
                                            item =>
                                                item.studentId === student.id
                                        );

                                        return (
                                            <TableRow key={student.id}>

                                                <TableCell>
                                                    {student.firstName}{' '}
                                                    {student.lastName}
                                                </TableCell>

                                                <TableCell>

                                                    <TextField
                                                        type="number"
                                                        size="small"
                                                        value={
                                                            marks[student.id] ?? ''
                                                        }
                                                        slotProps={{
                                                            htmlInput: {
                                                                min: 0,
                                                                max: selectedExam?.maxMarks,
                                                            },
                                                        }}
                                                        onChange={e =>
                                                            setMarks({
                                                                ...marks,
                                                                [student.id]: e.target.value,
                                                            })
                                                        }
                                                    />

                                                </TableCell>

                                                <TableCell>

                                                    <TextField
                                                        size="small"
                                                        value={
                                                            remarks[student.id] ?? ''
                                                        }
                                                        onChange={e =>
                                                            setRemarks({
                                                                ...remarks,
                                                                [student.id]: e.target.value,
                                                            })
                                                        }
                                                    />

                                                </TableCell>

                                                <TableCell>
                                                    {result
                                                        ? `${result.grade} (${result.percentage}%)`
                                                        : 'Not entered'}
                                                </TableCell>

                                            </TableRow>
                                        );

                                    })}

                                </TableBody>

                            </Table>
                        </TableContainer>

                    )}

                </DialogContent>

                <DialogActions>

                    <Button
                        onClick={() => setOpenResults(false)}
                    >
                        Close
                    </Button>

                    <Button
                        variant="contained"
                        onClick={saveResults}
                        disabled={
                            saving || examStudents.length === 0
                        }
                    >
                        {saving ? 'Saving...' : 'Save Results'}
                    </Button>

                </DialogActions>

            </Dialog>

            {/* NOTIFICATION */}

            <Snackbar
                open={Boolean(message)}
                autoHideDuration={4000}
                onClose={() => setMessage('')}
            >
                <Alert
                    severity="info"
                    onClose={() => setMessage('')}
                >
                    {message}
                </Alert>
            </Snackbar>

        </Box>
    );
}
