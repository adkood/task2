import React, { useState, useEffect, useCallback } from 'react';
import {
  Paper,
  Typography,
  Box,
  Chip,
  TextField,
  Button,
  Avatar,
  Collapse,
  IconButton,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Divider,
} from '@mui/material';
import {
  Reply as ReplyIcon,
  CheckCircle,
  RadioButtonUnchecked,
  ExpandMore,
  ExpandLess,
} from '@mui/icons-material';
import type { Doubt, Subject } from '../types/Doubt';
import { socketService } from '../services/socket';

interface DoubtCardProps {
  doubt: Doubt;
  onAddReply: (doubtId: string, message: string, repliedBy: string) => void;
  onResolve: (doubtId: string, resolvedBy: string) => void;
  subjectIcon: React.ReactNode;
}

export const DoubtCard: React.FC<DoubtCardProps> = ({
  doubt,
  onAddReply,
  onResolve,
  subjectIcon,
}) => {
  const [showReply, setShowReply] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [isResolutionPending, setIsResolutionPending] = useState(false);

  React.useEffect(() => {
    const doubtId = doubt.id;
    
    socketService.emit('join:doubt', doubtId); 

    const handleTypingStart = (data: { username: string; doubtId: string }) => {
      if (data.doubtId === doubtId && data.username !== 'current-user' && !typingUsers.includes(data.username)) {
        setTypingUsers(prev => [...prev, data.username]);
      }
    };

    const handleTypingStop = (data: { username: string }) => {
      setTypingUsers(prev => prev.filter(user => user !== data.username));
    };

    socketService.on('typing:start', handleTypingStart);
    socketService.on('typing:stop', handleTypingStop);

    const handleResolvePending = (data: { doubtId: string, resolvedBy: string, undoWindow: number }) => {
        if (data.doubtId === doubtId) {
            setIsResolutionPending(true);
            console.log(`Doubt ${doubtId} resolution pending...`);
        }
    };

    const handleResolveUndo = (data: { doubtId: string }) => {
        if (data.doubtId === doubtId) {
            setIsResolutionPending(false);
            console.log(`Doubt ${doubtId} resolution cancelled.`);
        }
    };
    
    socketService.on('doubt:resolve-pending', handleResolvePending);
    socketService.on('doubt:resolve-undo', handleResolveUndo);


    return () => {
      socketService.emit('leave:doubt', doubtId); 
      
      socketService.off('typing:start', handleTypingStart);
      socketService.off('typing:stop', handleTypingStop);
      socketService.off('doubt:resolve-pending', handleResolvePending);
      socketService.off('doubt:resolve-undo', handleResolveUndo);
    };
  }, [doubt.id, typingUsers]); 

  const handleSubmitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || doubt.resolved) return;

    setReplying(true);
    try {
      await onAddReply(doubt.id, replyText, 'current-user'); 
      setReplyText('');
      setShowReply(false);
      socketService.stopTyping(doubt.id);
    } catch (error) {
      console.error('Error adding reply:', error);
    } finally {
      setReplying(false);
    }
  };

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setReplyText(e.target.value);
    
    if (e.target.value.trim()) {
      socketService.startTyping('current-user', doubt.id);
    } else {
      socketService.stopTyping(doubt.id);
    }
  };

  const handleResolve = () => {
    onResolve(doubt.id, 'current-user'); 
  };
  
  const handleUndoResolve = () => {
    socketService.undoResolve(doubt.id);
    setIsResolutionPending(false);
  };

  const getStatusColor = () => {
    if (doubt?.resolved) return 'success';
    if (isResolutionPending) return 'error'; 
    if (doubt?.replies?.length === 0) return 'warning';
    return 'primary';
  };

  const getStatusText = () => {
    if (doubt?.resolved) return 'Resolved';
    if (isResolutionPending) return 'Resolving... (5s)';
    if (doubt?.replies?.length === 0) return 'Awaiting Reply';
    return 'Active Discussion';
  };

  const getStatusIcon = () => {
    if (doubt.resolved) return <CheckCircle />;
    return <RadioButtonUnchecked />;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <Paper 
      sx={{ 
        p: 3, 
        opacity: doubt.resolved ? 0.7 : 1,
        border: doubt.resolved ? '1px solid #e0e0e0' : isResolutionPending ? '2px solid red' : '1px solid transparent', 
        transition: 'all 0.2s ease',
      }}
    >
      <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
        <Box flex={1}>
          <Box display="flex" alignItems="center" gap={1} mb={1}>
            <Chip
              label={doubt.subject}
              size="small"
              variant="outlined"
            />
            <Chip
              icon={getStatusIcon()}
              label={getStatusText()}
              color={getStatusColor()}
              size="small"
            />
          </Box>
          
          <Typography variant="h6" gutterBottom>
            {doubt.title}
          </Typography>
          
          <Typography variant="body2" color="text.secondary" paragraph>
            {expanded ? doubt.description : `${doubt.description.slice(0, 150)}...`}
            {doubt.description && doubt.description.length > 150 && (
              <IconButton size="small" onClick={() => setExpanded(!expanded)}>
                {expanded ? <ExpandLess /> : <ExpandMore />}
              </IconButton>
            )}
          </Typography>
        </Box>
      </Box>

      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="caption" color="text.secondary">
          Posted by {doubt.createdBy} • {formatDate(doubt.createdAt)}
        </Typography>
        
        {!doubt.resolved && !isResolutionPending && (
          <Button
            startIcon={<ReplyIcon />}
            onClick={() => setShowReply(!showReply)}
            size="small"
          >
            Reply
          </Button>
        )}
      </Box>
      
      {isResolutionPending && (
          <Box display="flex" justifyContent="flex-end" mt={1}>
              <Button
                  onClick={handleUndoResolve}
                  color="warning"
                  variant="contained"
                  size="small"
              >
                  Undo Resolve
              </Button>
          </Box>
      )}

      {doubt?.replies?.length > 0 && (
        <Box mb={2}>
          <Typography variant="subtitle2" gutterBottom>
            Replies ({doubt?.replies?.length})
          </Typography>
          <List dense>
            {doubt.replies.map((reply, index) => (
              <React.Fragment key={reply.id}>
                <ListItem alignItems="flex-start">
                  <ListItemAvatar>
                    <Avatar sx={{ width: 32, height: 32 }}>
                      {reply.repliedBy[0].toUpperCase()}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={
                      <Box display="flex" justifyContent="space-between">
                        <Typography variant="subtitle2">
                          {reply.repliedBy}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatDate(reply.createdAt)}
                        </Typography>
                      </Box>
                    }
                    secondary={reply.message}
                  />
                </ListItem>
                {index < doubt.replies.length - 1 && <Divider variant="inset" component="li" />}
              </React.Fragment>
            ))}
          </List>
        </Box>
      )}

      {typingUsers?.length > 0 && (
        <Typography variant="caption" color="primary" fontStyle="italic">
          {typingUsers.join(', ')} {typingUsers?.length === 1 ? 'is' : 'are'} typing...
        </Typography>
      )}

      <Collapse in={showReply && !doubt.resolved && !isResolutionPending}>
        <Box component="form" onSubmit={handleSubmitReply} mt={2}>
          <TextField
            fullWidth
            multiline
            rows={3}
            placeholder="Type your reply..."
            value={replyText}
            onChange={handleTyping}
            disabled={replying}
            sx={{ mb: 1 }}
          />
          <Box display="flex" gap={1} justifyContent="flex-end">
            <Button
              onClick={() => {
                setShowReply(false);
                setReplyText('');
                socketService.stopTyping(doubt.id);
              }}
              disabled={replying}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={!replyText.trim() || replying}
            >
              {replying ? 'Posting...' : 'Post Reply'}
            </Button>
            <Button
              onClick={handleResolve}
              color="success"
              variant="outlined"
            >
              Mark Resolved
            </Button>
          </Box>
        </Box>
      </Collapse>

      {doubt.resolved && (
        <Box display="flex" justifyContent="flex-end" mt={1}>
          <Chip
            icon={<CheckCircle />}
            label="Resolved"
            color="success"
            variant="filled"
          />
        </Box>
      )}
    </Paper>
  );
};