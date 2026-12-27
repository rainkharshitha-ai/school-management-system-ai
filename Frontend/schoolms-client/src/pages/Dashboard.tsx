import {
    Box,
    Card,
    CardContent,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography,
} from '@mui/material';
import { useAuth } from '../AuthContext';
import { classLabel, classes, parents, students, teachers } from '../mockData';

function StatCard({ title, value }: { title: string; value: number }) {
    return (
        <Card>
            <CardContent>
                <Typography color="text.secondary">{title}</Typography>
                <Typography variant="h4">{value}</Typography>
            </CardContent>
        </Card>
    );
}

export default function Dashboard() {
    const { user } = useAuth();

    return (
        <>
            <Typography variant="h5" gutterBottom>
                Welcome, {user?.fullName}
            </Typography>

            <Box
                sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: 2,
                    mb: 4,
                }}
            >
                <StatCard title="Students" value={students.length} />
                {user?.role === 'Admin' && <StatCard title="Teachers" value={teachers.length} />}
                <StatCard title="Parents" value={parents.length} />
                <StatCard title="Classes" value={classes.length} />
            </Box>

            <Typography variant="h6" gutterBottom>
                Recent students
            </Typography>
            <TableContainer component={Paper}>
                <Table size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell>Admission No</TableCell>
                            <TableCell>Name</TableCell>
                            <TableCell>Class</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {students.slice(0, 5).map((s) => (
                            <TableRow key={s.id}>
                                <TableCell>{s.admissionNumber}</TableCell>
                                <TableCell>
                                    {s.firstName} {s.lastName}
                                </TableCell>
                                <TableCell>{classLabel(s.classId)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>
        </>
    );
}