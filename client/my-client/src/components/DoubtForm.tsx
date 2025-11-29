import React, { useState } from 'react';
import {
  Paper,
  TextField,
  Button,
  Box,
  Typography,
  MenuItem,
  CircularProgress,
} from '@mui/material';
import { PostAdd } from '@mui/icons-material';
import type { Subject } from '../types/Doubt';

interface DoubtFormProps {
  onSubmit: (doubtData: {
    title: string;
    description: string;
    subject: Subject;
    createdBy: string;
  }) => void;
}

export const DoubtForm: React.FC<DoubtFormProps> = ({ onSubmit }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    subject: 'Maths' as Subject,
    createdBy: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim() || !formData.description.trim() || !formData.createdBy.trim()) {
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(formData);
      setFormData({
        title: '',
        description: '',
        subject: 'Maths',
        createdBy: '',
      });
    } catch (error) {
      console.error('Error submitting doubt:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Box display="flex" alignItems="center" mb={2}>
        <PostAdd sx={{ mr: 1 }} />
        <Typography variant="h6">Post New Doubt</Typography>
      </Box>

      <form onSubmit={handleSubmit}>
        <TextField
          fullWidth
          label="Your Name"
          value={formData.createdBy}
          onChange={handleChange('createdBy')}
          margin="normal"
          required
        />

        <TextField
          fullWidth
          label="Doubt Title"
          value={formData.title}
          onChange={handleChange('title')}
          margin="normal"
          required
        />

        <TextField
          select
          fullWidth
          label="Subject"
          value={formData.subject}
          onChange={handleChange('subject')}
          margin="normal"
          required
        >
          <MenuItem value="Maths">Maths</MenuItem>
          <MenuItem value="Science">Science</MenuItem>
          <MenuItem value="English">English</MenuItem>
          <MenuItem value="Social Science">Social Science</MenuItem>
        </TextField>

        <TextField
          fullWidth
          label="Description"
          value={formData.description}
          onChange={handleChange('description')}
          margin="normal"
          multiline
          rows={4}
          required
          placeholder="Describe your doubt in detail..."
        />

        <Button
          type="submit"
          variant="contained"
          fullWidth
          sx={{ mt: 2 }}
          disabled={submitting || !formData.title.trim() || !formData.description.trim() || !formData.createdBy.trim()}
        >
          {submitting ? <CircularProgress size={24} /> : 'Post Doubt'}
        </Button>
      </form>
    </Paper>
  );
};