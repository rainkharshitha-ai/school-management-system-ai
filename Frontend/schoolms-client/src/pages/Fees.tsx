
import { useEffect, useState } from 'react';
import axios from 'axios';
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

interface Invoice {
    id: string;
    studentId: string;
    studentName: string;
    title: string;
    amount: number;
    paidAmount: number;
    balance: number;
    dueDate: string;
    status: string;
}

interface Student {
    id: string;
    firstName: string;
    lastName: string;
    admissionNumber: string;
}

interface PagedResult<T> {
    items: T[];
    totalCount: number;
}

interface FeeSummary {
    invoices: number;
    totalBilled: number;
    totalCollected: number;
    totalOutstanding: number;
    paidInvoices: number;
    overdueInvoices: number;
}

type ChipColor = 'success' | 'error' | 'warning' | 'default' | 'info';

const emptyInvoice = {
    studentId: '',
    title: '',
    amount: '',
    dueDate: '',
};

const emptyPayment = {
    amount: '',
    method: 'Cash',
    reference: '',
};

const METHODS = ['Cash', 'UPI', 'Bank Transfer', 'Card', 'Cheque'];

const money = (value: number) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
    }).format(value);

function getMessage(err: unknown, fallback: string): string {
    if (axios.isAxiosError(err)) {
        if (!err.response) {
            return 'Cannot reach the server. Is the API running?';
        }

        const data = err.response.data as { message?: string } | undefined;

        if (data?.message) return data.message;

        if (err.response.status === 403) {
            return 'You do not have permission to do this.';
        }
    }

    return fallback;
}

function statusColor(status: string): ChipColor {
    switch (status.toLowerCase()) {
        case 'paid':
            return 'success';
        case 'overdue':
            return 'error';
        case 'partiallypaid':
        case 'partially paid':
            return 'warning';
        case 'cancelled':
            return 'default';
        default:
            return 'info';
    }
}

export default function Fees() {
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [students, setStudents] = useState<Student[]>([]);
    const [summary, setSummary] = useState<FeeSummary | null>(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [openInvoice, setOpenInvoice] = useState(false);
    const [selectedInvoice, setSelectedInvoice] =
        useState<Invoice | null>(null);

    const [invoiceForm, setInvoiceForm] = useState(emptyInvoice);
    const [paymentForm, setPaymentForm] = useState(emptyPayment);

    const [saving, setSaving] = useState(false);

    const [toast, setToast] = useState<{
        text: string;
        severity: 'success' | 'error';
    } | null>(null);

    const loadData = async () => {
        setError('');

        try {
            const [invoiceResponse, summaryResponse] = await Promise.all([
                api.get<PagedResult<Invoice>>('/Fees', {
                    params: { page: 1, pageSize: 100 },
                }),
                api.get<FeeSummary>('/Fees/summary'),
            ]);

            setInvoices(invoiceResponse.data.items ?? []);
            setSummary(summaryResponse.data);
        } catch (err) {
            setError(getMessage(err, 'Unable to load fee information.'));
        } finally {
            setLoading(false);
        }
    };

    const loadStudents = async () => {
        try {
            const response = await api.get<PagedResult<Student>>('/Students', {
                params: { page: 1, pageSize: 100 },
            });

            setStudents(response.data.items ?? []);
        } catch {
            setStudents([]);
        }
    };

    useEffect(() => {
        void loadData();
        void loadStudents();
    }, []);

    const createInvoice = async () => {
        const amount = Number(invoiceForm.amount);

        if (
            !invoiceForm.studentId ||
            !invoiceForm.title.trim() ||
            !invoiceForm.dueDate
        ) {
            setToast({
                text: 'Please fill all invoice fields.',
                severity: 'error',
            });
            return;
        }

        if (!Number.isFinite(amount) || amount <= 0) {
            setToast({
                text: 'Amount must be more than 0.',
                severity: 'error',
            });
            return;
        }

        setSaving(true);

        try {
            await api.post('/Fees', {
                studentId: invoiceForm.studentId,
                title: invoiceForm.title.trim(),
                amount,
                dueDate: `${invoiceForm.dueDate}T00:00:00Z`,
            });

            setOpenInvoice(false);
            setInvoiceForm(emptyInvoice);

            setToast({
                text: 'Fee invoice created successfully.',
                severity: 'success',
            });

            await loadData();
        } catch (err) {
            setToast({
                text: getMessage(err, 'Unable to create invoice.'),
                severity: 'error',
            });
        } finally {
            setSaving(false);
        }
    };

    const openPayment = (invoice: Invoice) => {
        setSelectedInvoice(invoice);

        setPaymentForm({
            ...emptyPayment,
            amount: String(invoice.balance),
        });
    };

    const recordPayment = async () => {
        if (!selectedInvoice) return;

        const amount = Number(paymentForm.amount);

        if (!Number.isFinite(amount) || amount <= 0) {
            setToast({
                text: 'Enter a payment amount more than 0.',
                severity: 'error',
            });
            return;
        }

        if (amount > selectedInvoice.balance) {
            setToast({
                text: `Amount is more than the balance (${money(selectedInvoice.balance)}).`,
                severity: 'error',
            });
            return;
        }

        setSaving(true);

        try {
            await api.post(`/Fees/${selectedInvoice.id}/payments`, {
                amount,
                method: paymentForm.method,
                reference: paymentForm.reference.trim(),
            });

            setSelectedInvoice(null);
            setPaymentForm(emptyPayment);

            setToast({
                text: 'Payment recorded successfully.',
                severity: 'success',
            });

            await loadData();
        } catch (err) {
            setToast({
                text: getMessage(err, 'Unable to record payment.'),
                severity: 'error',
            });
        } finally {
            setSaving(false);
        }
    };

    const cancelInvoice = async (invoice: Invoice) => {
        if (!window.confirm(`Cancel invoice "${invoice.title}"?`)) {
            return;
        }

        setSaving(true);

        try {
            await api.post(`/Fees/${invoice.id}/cancel`);

            setToast({
                text: 'Invoice cancelled successfully.',
                severity: 'success',
            });

            await loadData();
        } catch (err) {
            setToast({
                text: getMessage(err, 'Unable to cancel invoice.'),
                severity: 'error',
            });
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

    const summaryCards = summary
        ? [
            {
                label: 'Total Billed',
                value: money(summary.totalBilled),
            },
            {
                label: 'Collected',
                value: money(summary.totalCollected),
            },
            {
                label: 'Outstanding',
                value: money(summary.totalOutstanding),
            },
            {
                label: 'Overdue Invoices',
                value: String(summary.overdueInvoices),
            },
        ]
        : [];

    return (
        <Box>
            {/* Page Header */}
            <Box
                sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 3,
                    flexWrap: 'wrap',
                    gap: 2,
                }}
            >
                <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                    Fee Management
                </Typography>

                <Button
                    variant="contained"
                    onClick={() => setOpenInvoice(true)}
                >
                    Create Fee Invoice
                </Button>
            </Box>

            {/* Error Message */}
            {error && (
                <Alert
                    severity="error"
                    sx={{ mb: 2 }}
                    action={
                        <Button
                            color="inherit"
                            size="small"
                            onClick={() => void loadData()}
                        >
                            Retry
                        </Button>
                    }
                >
                    {error}
                </Alert>
            )}

            {/* Summary Cards */}
            {summaryCards.length > 0 && (
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: 2,
                        mb: 3,
                    }}
                >
                    {summaryCards.map((card) => (
                        <Paper key={card.label} sx={{ p: 2 }}>
                            <Typography variant="body2" color="text.secondary">
                                {card.label}
                            </Typography>

                            <Typography
                                variant="h6"
                                sx={{ fontWeight: 'bold', mt: 0.5 }}
                            >
                                {card.value}
                            </Typography>
                        </Paper>
                    ))}
                </Box>
            )}

            {/* Invoices Table */}
            <TableContainer component={Paper}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCell>Student</TableCell>
                            <TableCell>Title</TableCell>
                            <TableCell align="right">Total</TableCell>
                            <TableCell align="right">Paid</TableCell>
                            <TableCell align="right">Balance</TableCell>
                            <TableCell>Due Date</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell align="right">Actions</TableCell>
                        </TableRow>
                    </TableHead>

                    <TableBody>
                        {invoices.map((inv) => {
                            const statusLower = inv.status.toLowerCase();

                            const canAct =
                                statusLower !== 'paid' &&
                                statusLower !== 'cancelled';

                            return (
                                <TableRow key={inv.id}>
                                    <TableCell>
                                        {inv.studentName || inv.studentId}
                                    </TableCell>

                                    <TableCell>{inv.title}</TableCell>

                                    <TableCell align="right">
                                        {money(inv.amount)}
                                    </TableCell>

                                    <TableCell align="right">
                                        {money(inv.paidAmount)}
                                    </TableCell>

                                    <TableCell align="right">
                                        {money(inv.balance)}
                                    </TableCell>

                                    <TableCell>
                                        {inv.dueDate?.slice(0, 10)}
                                    </TableCell>

                                    <TableCell>
                                        <Chip
                                            size="small"
                                            label={inv.status}
                                            color={statusColor(inv.status)}
                                        />
                                    </TableCell>

                                    <TableCell align="right">
                                        {canAct && (
                                            <Box
                                                sx={{
                                                    display: 'flex',
                                                    gap: 1,
                                                    justifyContent: 'flex-end',
                                                }}
                                            >
                                                {inv.balance > 0 && (
                                                    <Button
                                                        size="small"
                                                        variant="outlined"
                                                        disabled={saving}
                                                        onClick={() => openPayment(inv)}
                                                    >
                                                        Record Payment
                                                    </Button>
                                                )}

                                                <Button
                                                    size="small"
                                                    color="error"
                                                    disabled={saving}
                                                    onClick={() => void cancelInvoice(inv)}
                                                >
                                                    Cancel
                                                </Button>
                                            </Box>
                                        )}
                                    </TableCell>
                                </TableRow>
                            );
                        })}

                        {invoices.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={8} align="center">
                                    <Typography color="text.secondary" sx={{ py: 3 }}>
                                        No fee invoices found.
                                    </Typography>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* Create Invoice Dialog */}
            <Dialog
                open={openInvoice}
                onClose={() => !saving && setOpenInvoice(false)}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle>Create Fee Invoice</DialogTitle>

                <DialogContent
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                        pt: 1,
                    }}
                >
                    <TextField
                        select
                        label="Student"
                        value={invoiceForm.studentId}
                        onChange={(e) =>
                            setInvoiceForm({
                                ...invoiceForm,
                                studentId: e.target.value,
                            })
                        }
                        fullWidth
                        margin="dense"
                        required
                    >
                        {students.map((s) => (
                            <MenuItem key={s.id} value={s.id}>
                                {s.admissionNumber} - {s.firstName} {s.lastName}
                            </MenuItem>
                        ))}
                    </TextField>

                    <TextField
                        label="Invoice Title"
                        placeholder="e.g., Term 1 Tuition Fee"
                        value={invoiceForm.title}
                        onChange={(e) =>
                            setInvoiceForm({
                                ...invoiceForm,
                                title: e.target.value,
                            })
                        }
                        fullWidth
                        required
                    />

                    <TextField
                        label="Amount (INR)"
                        type="number"
                        value={invoiceForm.amount}
                        onChange={(e) =>
                            setInvoiceForm({
                                ...invoiceForm,
                                amount: e.target.value,
                            })
                        }
                        inputProps={{ min: 0, step: 0.01 }}
                        fullWidth
                        required
                    />

                    <TextField
                        label="Due Date"
                        type="date"
                        value={invoiceForm.dueDate}
                        onChange={(e) =>
                            setInvoiceForm({
                                ...invoiceForm,
                                dueDate: e.target.value,
                            })
                        }
                        slotProps={{ inputLabel: { shrink: true } }}
                        fullWidth
                        required
                    />

                    {students.length === 0 && (
                        <Alert severity="warning">
                            No students are available. Please check the Students API.
                        </Alert>
                    )}
                </DialogContent>

                <DialogActions>
                    <Button
                        onClick={() => setOpenInvoice(false)}
                        disabled={saving}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant="contained"
                        onClick={() => void createInvoice()}
                        disabled={saving || students.length === 0}
                    >
                        {saving ? 'Saving...' : 'Create'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Record Payment Dialog */}
            <Dialog
                open={!!selectedInvoice}
                onClose={() => !saving && setSelectedInvoice(null)}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle>Record Payment</DialogTitle>

                <DialogContent
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                        pt: 1,
                    }}
                >
                    {selectedInvoice && (
                        <Typography variant="body2" color="text.secondary">
                            {selectedInvoice.title} — Balance:{' '}
                            {money(selectedInvoice.balance)}
                        </Typography>
                    )}

                    <TextField
                        label="Payment Amount"
                        type="number"
                        value={paymentForm.amount}
                        onChange={(e) =>
                            setPaymentForm({
                                ...paymentForm,
                                amount: e.target.value,
                            })
                        }
                        inputProps={{ min: 0, step: 0.01 }}
                        fullWidth
                        margin="dense"
                        required
                    />

                    <TextField
                        select
                        label="Payment Method"
                        value={paymentForm.method}
                        onChange={(e) =>
                            setPaymentForm({
                                ...paymentForm,
                                method: e.target.value,
                            })
                        }
                        fullWidth
                    >
                        {METHODS.map((method) => (
                            <MenuItem key={method} value={method}>
                                {method}
                            </MenuItem>
                        ))}
                    </TextField>

                    <TextField
                        label="Reference / Transaction ID (Optional)"
                        value={paymentForm.reference}
                        onChange={(e) =>
                            setPaymentForm({
                                ...paymentForm,
                                reference: e.target.value,
                            })
                        }
                        fullWidth
                    />
                </DialogContent>

                <DialogActions>
                    <Button
                        onClick={() => setSelectedInvoice(null)}
                        disabled={saving}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant="contained"
                        onClick={() => void recordPayment()}
                        disabled={saving}
                    >
                        {saving ? 'Saving...' : 'Save Payment'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Snackbar Notification */}
            <Snackbar
                open={!!toast}
                autoHideDuration={4000}
                onClose={() => setToast(null)}
            >
                {toast ? (
                    <Alert
                        severity={toast.severity}
                        onClose={() => setToast(null)}
                        sx={{ width: '100%' }}
                    >
                        {toast.text}
                    </Alert>
                ) : (
                    <span />
                )}
            </Snackbar>
        </Box>
    );
}
