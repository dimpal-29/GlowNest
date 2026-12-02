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

// 1. Backend se saare packages fetch karne ke liye thunk
export const fetchPackages = createAsyncThunk(
  'packages/fetchPackages',
  async (_, { rejectWithValue }) => {
    try {
      const data = await api.get('/packages');
      if (Array.isArray(data)) {
        return data;
      }
      return [];
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to fetch packages'));
    }
  }
);

// 2. Naya package add karne ke liye thunk
export const addPackage = createAsyncThunk(
  'packages/addPackage',
  async (packageData, { rejectWithValue }) => {
    try {
      const data = await api.post('/packages', packageData);
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to add package'));
    }
  }
);

// 3. Existing package update karne ke liye thunk
export const updatePackage = createAsyncThunk(
  'packages/updatePackage',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const data = await api.patch(`/packages/${id}`, payload);
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to update package'));
    }
  }
);

// 4. Package delete karne ke liye thunk
export const deletePackage = createAsyncThunk(
  'packages/deletePackage',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/packages/${id}`);
      return id;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to delete package'));
    }
  }
);

const initialState = {
  items: [],
  loading: false,
  mutationLoading: false,
  error: null,
};

const packagesSlice = createSlice({
  name: 'packages',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Fetch Packages
      .addCase(fetchPackages.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPackages.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchPackages.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to fetch packages';
      })

      // Add Package
      .addCase(addPackage.pending, (state) => {
        state.mutationLoading = true;
        state.error = null;
      })
      .addCase(addPackage.fulfilled, (state, action) => {
        state.mutationLoading = false;
        state.items.push(action.payload);
      })
      .addCase(addPackage.rejected, (state, action) => {
        state.mutationLoading = false;
        state.error = action.payload || 'Failed to add package';
      })

      // Update Package
      .addCase(updatePackage.pending, (state) => {
        state.mutationLoading = true;
        state.error = null;
      })
      .addCase(updatePackage.fulfilled, (state, action) => {
        state.mutationLoading = false;
        const index = state.items.findIndex(
          (item) => String(item.id) === String(action.payload.id)
        );
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      .addCase(updatePackage.rejected, (state, action) => {
        state.mutationLoading = false;
        state.error = action.payload || 'Failed to update package';
      })

      // Delete Package
      .addCase(deletePackage.pending, (state) => {
        state.mutationLoading = true;
        state.error = null;
      })
      .addCase(deletePackage.fulfilled, (state, action) => {
        state.mutationLoading = false;
        state.items = state.items.filter(
          (item) => String(item.id) !== String(action.payload)
        );
      })
      .addCase(deletePackage.rejected, (state, action) => {
        state.mutationLoading = false;
        state.error = action.payload || 'Failed to delete package';
      });
  },
});

export default packagesSlice.reducer;
