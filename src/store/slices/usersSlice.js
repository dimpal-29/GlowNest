import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../../api';

// Helper: Axios error se simple message nikalne ke liye
function getErrorMessage(error, defaultMessage) {
  if (error.response && error.response.data && error.response.data.message) {
    return error.response.data.message;
  } else if (error.response && error.response.data && error.response.data.error) {
    return error.response.data.error;
  } else if (error.message) {
    return error.message;
  }
  return defaultMessage;
}

// 1. Saare users fetch karne ke liye thunk
export const fetchUsers = createAsyncThunk(
  'users/fetchUsers',
  async (_, { rejectWithValue }) => {
    try {
      const data = await api.get('/users');
      if (Array.isArray(data)) {
        return data;
      }
      return [];
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to fetch users'));
    }
  }
);

// 2. Single user ki details fetch karne ke liye thunk
export const fetchUserById = createAsyncThunk(
  'users/fetchUserById',
  async (id, { rejectWithValue }) => {
    try {
      const data = await api.get(`/users/${id}`);
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to fetch user details'));
    }
  }
);

const initialState = {
  items: [],
  selectedUser: null,
  loading: false,
  detailLoading: false,
  error: null,
};

const usersSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Fetch All Users
      .addCase(fetchUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to fetch users';
      })

      // Fetch Single User By ID
      .addCase(fetchUserById.pending, (state) => {
        state.detailLoading = true;
        state.selectedUser = null;
        state.error = null;
      })
      .addCase(fetchUserById.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.selectedUser = action.payload;
      })
      .addCase(fetchUserById.rejected, (state, action) => {
        state.detailLoading = false;
        state.error = action.payload || 'Failed to fetch user details';
      });
  },
});

export default usersSlice.reducer;
