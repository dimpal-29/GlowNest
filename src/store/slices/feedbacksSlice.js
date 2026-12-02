import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../../api';
import { getErrorMessage } from '../../utils/errorHelper.js';

// 1. Backend se saare feedbacks fetch karne ke liye thunk
export const fetchFeedbacks = createAsyncThunk(
  'feedbacks/fetchFeedbacks',
  async (_, { rejectWithValue }) => {
    try {
      const data = await api.get('/feedbacks');
      if (Array.isArray(data)) {
        return data;
      }
      return [];
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to fetch feedbacks'));
    }
  }
);

// 2. Customer feedback submit karne ke liye thunk
export const submitFeedback = createAsyncThunk(
  'feedbacks/submitFeedback',
  async (feedbackData, { rejectWithValue }) => {
    try {
      const data = await api.post('/feedbacks', feedbackData);
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to submit feedback'));
    }
  }
);

const initialState = {
  items: [],
  loading: false,
  submitLoading: false,
  error: null,
};

const feedbacksSlice = createSlice({
  name: 'feedbacks',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Fetch Feedbacks
      .addCase(fetchFeedbacks.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFeedbacks.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchFeedbacks.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to fetch feedbacks';
      })

      // Submit Feedback
      .addCase(submitFeedback.pending, (state) => {
        state.submitLoading = true;
        state.error = null;
      })
      .addCase(submitFeedback.fulfilled, (state, action) => {
        state.submitLoading = false;
        state.items.push(action.payload);
      })
      .addCase(submitFeedback.rejected, (state, action) => {
        state.submitLoading = false;
        state.error = action.payload || 'Failed to submit feedback';
      });
  },
});

export default feedbacksSlice.reducer;
