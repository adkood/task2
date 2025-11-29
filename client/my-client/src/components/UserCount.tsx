import React, { useState, useEffect } from 'react';
import { Paper, Typography, Box, Chip } from '@mui/material';
import { People } from '@mui/icons-material';
import { socketService } from '../services/socket';

export const UserCount: React.FC = () => {
  const [userCount, setUserCount] = useState(0);

  useEffect(() => {
    const handleUserCount = (data: { count: number }) => {
      setUserCount(data.count);
    };

    socketService.on('user:count', handleUserCount);

    return () => {
      socketService.off('user:count', handleUserCount);
    };
  }, []);

  return (
    <Paper sx={{ p: 2, mt: 2 }}>
      <Box display="flex" alignItems="center" justifyContent="space-between">
        <Box display="flex" alignItems="center">
          <People sx={{ mr: 1, color: 'primary.main' }} />
          <Typography variant="body2">
            Live Users
          </Typography>
        </Box>
        <Chip 
          label={userCount} 
          color="primary" 
          variant="filled"
          size="small"
        />
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
        Connected to the doubts platform
      </Typography>
    </Paper>
  );
};