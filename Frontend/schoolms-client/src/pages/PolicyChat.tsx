import { useEffect, useState } from 'react';
import axios from 'axios';
import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    Paper,
    Snackbar,
    TextField,
    Typography,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import api from '../api';

interface Message {
    sender: 'user' | 'bot';
    text: string;
    sources?: string[];
}

interface PolicyDoc {
    title: string;
    sections: number;
}

export default function PolicyChat() {
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [docs, setDocs] = useState<PolicyDoc[]>([]);
    const [question, setQuestion] = useState('');
    const [messages, setMessages] = useState<Message[]>([
        {
            sender: 'bot',
            text: 'Hello! Ask me anything about school rules, attendance policies, exams, or fees.',
        },
    ]);
    const [loading, setLoading] = useState(false);
    const [toast, setToast] = useState<{
        text: string;
        severity: 'success' | 'error';
    } | null>(null);

    const loadDocs = async () => {
        try {
            const res = await api.get<PolicyDoc[]>('/Rag/documents');
            setDocs(res.data ?? []);
        } catch {
            // Ignore if backend has no documents yet
        }
    };

    useEffect(() => {
        void loadDocs();
    }, []);

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!title.trim()) {
            setTitle(file.name.replace(/\.[^/.]+$/, ''));
        }
        const reader = new FileReader();
        reader.onload = () => setContent(String(reader.result ?? ''));
        reader.readAsText(file);
    };

    const handleUploadPolicy = async () => {
        try {
            const res = await api.post<{ message: string }>('/Rag/upload', {
                title: title.trim(),
                content: content.trim(),
            });
            setToast({ text: res.data.message, severity: 'success' });
            setTitle('');
            setContent('');
            await loadDocs();
        } catch (err) {
            const msg = axios.isAxiosError(err)
                ? (err.response?.data as { message?: string })?.message ||
                'Only Admin or Principal can upload policy documents.'
                : 'Failed to upload policy document.';
            setToast({ text: msg, severity: 'error' });
        }
    };

    const handleAsk = async () => {
        if (!question.trim() || loading) return;
        const userQ = question.trim();
        setMessages((prev) => [...prev, { sender: 'user', text: userQ }]);
        setQuestion('');
        setLoading(true);

        try {
            const res = await api.post<{ answer: string; sources?: string[] }>(
                '/Rag/ask',
                { question: userQ }
            );
            setMessages((prev) => [
                ...prev,
                { sender: 'bot', text: res.data.answer, sources: res.data.sources },
            ]);
        } catch (err) {
            const msg = axios.isAxiosError(err)
                ? (err.response?.data as { message?: string })?.message ||
                'Unable to reach the Policy Assistant right now.'
                : 'Unable to reach the Policy Assistant right now.';
            setMessages((prev) => [...prev, { sender: 'bot', text: msg }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box>
            <Typography variant="h5" gutterBottom>
                School Policy RAG Chatbot
            </Typography>

            {/* Policy Upload Panel (Admin / Principal) */}
            <Paper sx={{ p: 2, mb: 3 }}>
                <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                    Upload School Policy Document (Admin / Principal)
                </Typography>

                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2 }}>
                    <TextField
                        size="small"
                        label="Policy Title (e.g. Attendance & Leave Policy)"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        sx={{ minWidth: 280 }}
                    />
                    <Button variant="outlined" component="label">
                        Load .txt / .md File
                        <input
                            type="file"
                            hidden
                            accept=".txt,.md,.csv"
                            onChange={handleFileUpload}
                        />
                    </Button>
                </Box>

                <TextField
                    multiline
                    rows={3}
                    fullWidth
                    label="Paste Policy Text (separate sections with a blank line)"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    sx={{ mb: 2 }}
                />

                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.5,
                        flexWrap: 'wrap',
                    }}
                >
                    <Button
                        variant="contained"
                        onClick={() => void handleUploadPolicy()}
                        disabled={!title.trim() || !content.trim()}
                    >
                        Index Policy
                    </Button>

                    {docs.map((d) => (
                        <Chip
                            key={d.title}
                            label={`${d.title} (${d.sections} sections)`}
                            size="small"
                            color="primary"
                            variant="outlined"
                        />
                    ))}
                </Box>
            </Paper>

            {/* Chat Window */}
            <Paper
                sx={{
                    p: 2,
                    mb: 2,
                    height: 340,
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 1.5,
                }}
            >
                {messages.map((m, idx) => (
                    <Box
                        key={idx}
                        sx={{
                            alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                            bgcolor: m.sender === 'user' ? 'primary.main' : 'action.hover',
                            color:
                                m.sender === 'user' ? 'primary.contrastText' : 'text.primary',
                            p: 1.5,
                            borderRadius: 2,
                            maxWidth: '80%',
                            whiteSpace: 'pre-wrap',
                        }}
                    >
                        <Typography variant="body2">{m.text}</Typography>
                        {m.sources && m.sources.length > 0 && (
                            <Typography
                                variant="caption"
                                sx={{ display: 'block', mt: 0.5, opacity: 0.8 }}
                            >
                                Sources: {m.sources.join(', ')}
                            </Typography>
                        )}
                    </Box>
                ))}
                {loading && <CircularProgress size={24} />}
            </Paper>

            {/* Ask Input Bar */}
            <Box sx={{ display: 'flex', gap: 1 }}>
                <TextField
                    fullWidth
                    size="small"
                    placeholder="Ask a question about school policies..."
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleAsk();
                    }}
                />
                <Button
                    variant="contained"
                    endIcon={<SendIcon />}
                    onClick={() => void handleAsk()}
                    disabled={loading || !question.trim()}
                >
                    Ask
                </Button>
            </Box>

            <Snackbar
                open={!!toast}
                autoHideDuration={3500}
                onClose={() => setToast(null)}
            >
                {toast ? (
                    <Alert severity={toast.severity} onClose={() => setToast(null)}>
                        {toast.text}
                    </Alert>
                ) : undefined}
            </Snackbar>
        </Box>
    );
}
