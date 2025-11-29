import React, { useState, useEffect, useCallback } from 'react';
import {
    Container,
    Grid,
    Paper,
    Typography,
    Box,
    Chip,
    TextField,
    MenuItem,
    InputAdornment,
    CircularProgress,
    Alert,
    Snackbar,
} from '@mui/material';
import { Search, Calculate, Science, Language, Public } from '@mui/icons-material';
import type { Doubt, Subject } from '../types/Doubt';
import { doubtService } from '../services/api'; 
import { socketService } from '../services/socket'; 
import { DoubtForm } from '../components/DoubtForm'; 
import { DoubtCard } from '../components/DoubtCard'; 
import { UserCount } from '../components/UserCount'; 

type FilterStatus = 'all' | 'active' | 'resolved';

export const Doubts: React.FC = () => {
    const [doubts, setDoubts] = useState<Doubt[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string>('');
    const [filterSubject, setFilterSubject] = useState<Subject | 'all'>('all');
    const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [snackbar, setSnackbar] = useState({ open: false, message: '' });

    const subjects: Subject[] = ['Maths', 'Science', 'English', 'Social Science'];

    const showSnackbar = (message: string) => {
        setSnackbar({ open: true, message });
    };

    const fetchDoubts = async () => {
        try {
            setLoading(true);
            const data = await doubtService.getAllDoubts();
            setDoubts(data);
        } catch (err) {
            setError('Failed to fetch doubts');
            console.error('Error fetching doubts:', err);
        } finally {
            setLoading(false);
        }
    };

    const setupSocketListeners = () => {
        socketService.on('doubt:created', (newDoubt: Doubt) => {
            setDoubts(prev => {
                if (filterSubject !== 'all' && newDoubt.subject !== filterSubject) {
                    return prev; 
                }
                return [newDoubt, ...prev];
            });
            showSnackbar(`New doubt posted in ${newDoubt.subject}`);
        });

        socketService.on('doubt:replied', (data: { doubt: Doubt; reply: any }) => {
            setDoubts(prev => prev.map(doubt =>
                doubt.id === data.doubt.id ? data.doubt : doubt
            ));
            
            if (data.reply.repliedBy !== 'current-user') { 
                showSnackbar(`New reply to: ${data.doubt.title}`);
            }
        });

        socketService.on('doubt:resolved', (resolvedDoubt: Doubt) => {
            setDoubts(prev => prev.map(doubt =>
                doubt.id === resolvedDoubt.id ? resolvedDoubt : doubt
            ));
            showSnackbar(`Doubt resolved: ${resolvedDoubt.title}`);
        });

        socketService.on('doubt:resolve-pending', (data: { doubtId: string }) => {
            console.log('Resolve pending for doubt:', data.doubtId);
        });

        socketService.on('doubt:resolve-undo', (data: { doubtId: string }) => {
            console.log('Resolve cancelled for doubt:', data.doubtId);
        });
    };

    useEffect(() => {
        fetchDoubts();
        setupSocketListeners();
        socketService.connect();

        socketService.joinGeneralFeed();

        return () => {
            socketService.disconnect();
        };
    }, []);

    useEffect(() => {
        const currentSubject = filterSubject;
        let previousSubject: Subject | 'all' | null = null;

        return () => {
            if (previousSubject && previousSubject !== 'all') {
                socketService.leaveSubject(previousSubject);
                console.log(`Leaving subject room: ${previousSubject}`);
            }
        };
    }, [filterSubject]);
    
    useEffect(() => {
        const currentSubject = filterSubject;
        
        if (currentSubject !== 'all') {
            socketService.joinSubject(currentSubject);
            console.log(`Joining subject room: ${currentSubject}`);
        }
        
    }, [filterSubject]);


    const filteredDoubts = doubts
        .filter(doubt => {
            if (filterSubject !== 'all' && doubt.subject !== filterSubject) {
                return false;
            }

            if (filterStatus === 'active' && doubt.resolved) return false;
            if (filterStatus === 'resolved' && !doubt.resolved) return false;

            if (searchQuery) {
                const query = searchQuery.toLowerCase();
                return (
                    doubt.title.toLowerCase().includes(query) ||
                    doubt.description.toLowerCase().includes(query) ||
                    doubt.createdBy.toLowerCase().includes(query)
                );
            }

            return true;
        })
        .sort((a, b) => {
            if (a.resolved && !b.resolved) return 1;
            if (!a.resolved && b.resolved) return -1;
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

    const handleCreateDoubt = async (doubtData: any) => {
        try {
            const tempDoubt: Doubt = {
                id: `temp-${Date.now()}`,
                ...doubtData,
                replies: [],
                resolved: false,
                createdAt: new Date().toISOString(),
            };

            setDoubts(prev => [tempDoubt, ...prev]);

            const newDoubt = await doubtService.createDoubt(doubtData);

            setDoubts(prev => prev.map(doubt =>
                doubt.id === tempDoubt.id ? newDoubt : doubt
            ).filter(d => !d.id.startsWith('temp-') || d.id === newDoubt.id));

            showSnackbar('Doubt posted successfully!');
        } catch (err) {
            setError('Failed to create doubt');
            setDoubts(prev => prev.filter(doubt => !doubt.id.startsWith('temp-')));
        }
    };

    const handleAddReply = async (doubtId: string, message: string, repliedBy: string) => {
        try {
            const replyData = { message, repliedBy };
            await doubtService.addReply(doubtId, replyData);
        } catch (err) {
            setError('Failed to add reply');
        }
    };

    const handleResolveDoubt = async (doubtId: string, resolvedBy: string) => {
        try {
            await doubtService.resolveDoubt(doubtId, { resolvedBy });
        } catch (err) {
            setError('Failed to resolve doubt');
        }
    };

    const getSubjectIcon = (subject: Subject) => {
        const icons = {
            Maths: <Calculate />,
            Science: <Science />,
            English: <Language />,
            'Social Science': <Public />,
        };
        return icons[subject];
    };

    if (loading && doubts.length === 0) {
        return (
            <Container maxWidth="lg" sx={{ py: 4 }}>
                <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
                    <CircularProgress />
                </Box>
            </Container>
        );
    }

    return (
        <Container maxWidth="lg" sx={{ py: 4 }}>
            <Box display="flex" gap={4} flexDirection={{ xs: 'column', md: 'row' }}>
                <Box width={{ xs: '100%', md: '33%' }}>
                    <Box position="sticky" top={100}>
                        <DoubtForm onSubmit={handleCreateDoubt} />

                        <Paper sx={{ p: 3, mt: 3 }}>
                            <Typography variant="h6" gutterBottom>
                                Filters
                            </Typography>

                            <TextField
                                select
                                fullWidth
                                label="Subject"
                                value={filterSubject}
                                onChange={(e) => setFilterSubject(e.target.value as Subject | 'all')}
                                sx={{ mb: 2 }}
                            >
                                <MenuItem value="all">All Subjects</MenuItem>
                                {subjects.map(subject => (
                                    <MenuItem key={subject} value={subject}>{subject}</MenuItem>
                                ))}
                            </TextField>

                            <TextField
                                select
                                fullWidth
                                label="Status"
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value as FilterStatus)}
                                sx={{ mb: 2 }}
                            >
                                <MenuItem value="all">All Doubts</MenuItem>
                                <MenuItem value="active">Active Only</MenuItem>
                                <MenuItem value="resolved">Resolved Only</MenuItem>
                            </TextField>

                            <TextField
                                fullWidth
                                placeholder="Search doubts..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <Search />
                                        </InputAdornment>
                                    ),
                                }}
                            />
                        </Paper>

                        <UserCount />
                    </Box>
                </Box>

                <Grid width={{ xs: '100%', md: '67%' }}>
                    <Box mb={3}>
                        <Typography variant="h4" gutterBottom>
                            Live Doubts Feed
                        </Typography>
                        <Chip
                            label={`${filteredDoubts.filter(d => !d.resolved).length} active doubts`}
                            color="primary"
                            variant="outlined"
                        />
                    </Box>

                    {error && (
                        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
                            {error}
                        </Alert>
                    )}

                    {filteredDoubts.length === 0 ? (
                        <Paper sx={{ p: 4, textAlign: 'center' }}>
                            <Typography variant="h6" color="text.secondary">
                                No doubts found
                            </Typography>
                            <Typography color="text.secondary">
                                {searchQuery || filterSubject !== 'all' || filterStatus !== 'all'
                                    ? 'Try changing your filters or search query'
                                    : 'Be the first to post a doubt!'}
                            </Typography>
                        </Paper>
                    ) : (
                        <Box sx={{ '& > *': { mb: 2 } }}>
                            {filteredDoubts.map((doubt) => (
                                <DoubtCard
                                    key={doubt.id}
                                    doubt={doubt}
                                    onAddReply={handleAddReply}
                                    onResolve={handleResolveDoubt}
                                    subjectIcon={getSubjectIcon(doubt.subject)}
                                />
                            ))}
                        </Box>
                    )}
                </Grid>
            </Box>

            <Snackbar
                open={snackbar.open}
                autoHideDuration={4000}
                onClose={() => setSnackbar({ ...snackbar, open: false })}
                message={snackbar.message}
            />
        </Container>
    );
};