import { useState } from 'react';
import axios from 'axios';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    MenuItem,
    Paper,
    TextField,
    Typography,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import api from '../api';

function errorText(err: unknown): string {
    if (axios.isAxiosError(err)) {
        const data = err.response?.data as { message?: string; title?: string } | undefined;
        return data?.message || data?.title || err.message || 'Request failed.';
    }
    if (err instanceof Error) return err.message;
    return 'Something went wrong.';
}

export default function AiAssistant() {
    const [type, setType] = useState('homework');
    const [grade, setGrade] = useState('8');
    const [topic, setTopic] = useState('');
    const [result, setResult] = useState('');
    const [error, setError] = useState('');
    const [details, setDetails] = useState('');
    const [loading, setLoading] = useState(false);
    const [copied, setCopied] = useState(false);

    const handleGenerate = async () => {
        setLoading(true);
        setResult('');
        setError('');
        setDetails('');
        setCopied(false);
        try {
            const res = await api.post<{ result: string }>('/Ai/generate', {
                type,
                topic: topic.trim(),
                grade: grade.trim(),
            });
            setResult(res.data.result);
        } catch (err) {
            setError(errorText(err));
            if (axios.isAxiosError(err)) {
                const data = err.response?.data as { details?: string } | undefined;
                if (data?.details) setDetails(data.details.slice(0, 400));
            }
        } finally {
            setLoading(false);
        }
    };

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(result);
            setCopied(true);
        } catch {
            setCopied(false);
        }
    };

    return (
        <Box>
            <Typography variant="h5" gutterBottom>
                AI Teaching Assistant
            </Typography>

            <Paper sx={{ p: 2, mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <TextField
                    select
                    size="small"
                    label="Tool"
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    sx={{ minWidth: 200 }}
                >
                    <MenuItem value="homework">Homework Generator</MenuItem>
                    <MenuItem value="quiz">Quiz Generator</MenuItem>
                    <MenuItem value="report">Report Card Comment</MenuItem>
                </TextField>

                {type !== 'report' && (
                    <TextField
                        size="small"
                        label="Grade / Class"
                        value={grade}
                        onChange={(e) => setGrade(e.target.value)}
                        sx={{ width: 120 }}
                    />
                )}

                <TextField
                    size="small"
                    label={
                        type === 'report'
                            ? 'Student performance notes'
                            : 'Topic (example: Photosynthesis)'
                    }
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    sx={{ minWidth: 280, flexGrow: 1 }}
                />

                <Button
                    variant="contained"
                    onClick={() => void handleGenerate()}
                    disabled={loading || !topic.trim()}
                >
                    {loading ? 'Generating...' : 'Generate with AI'}
                </Button>
            </Paper>

            {loading && <CircularProgress />}

            {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                    {details && (
                        <Typography variant="caption" component="div" sx={{ mt: 1 }}>
                            {details}
                        </Typography>
                    )}
                </Alert>
            )}

            {result && (
                <Paper sx={{ p: 3, whiteSpace: 'pre-wrap', bgcolor: 'action.hover' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                        <Typography variant="subtitle2" color="text.secondary" sx={{ flexGrow: 1 }}>
                            Generated output
                        </Typography>
                        <Button
                            size="small"
                            startIcon={<ContentCopyIcon />}
                            onClick={() => void handleCopy()}
                        >
                            {copied ? 'Copied' : 'Copy'}
                        </Button>
                    </Box>
                    <Typography variant="body1">{result}</Typography>
                </Paper>
            )}
        </Box>
    );
}
