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

// 1. Backend se saari services fetch karne ke liye thunk
export const fetchServices = createAsyncThunk(
  'services/fetchServices',
  async (_, { rejectWithValue }) => {
    try {
      const data = await api.get('/services');
      if (Array.isArray(data)) {
        return data;
      }
      return [];
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to fetch services'));
    }
  }
);

// 2. Nayi service add karne ke liye thunk
export const addService = createAsyncThunk(
  'services/addService',
  async (serviceData, { rejectWithValue }) => {
    try {
      const data = await api.post('/services', serviceData);
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to add service'));
    }
  }
);

// 3. Existing service update karne ke liye thunk
export const updateService = createAsyncThunk(
  'services/updateService',
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const data = await api.patch(`/services/${id}`, payload);
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to update service'));
    }
  }
);

// 4. Service delete karne ke liye thunk
export const deleteService = createAsyncThunk(
  'services/deleteService',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/services/${id}`);
      return id;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to delete service'));
    }
  }
);

const initialState = {
  items: [],
  loading: false,
  mutationLoading: false,
  error: null,
};

const servicesSlice = createSlice({
  name: 'services',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Fetch Services
      .addCase(fetchServices.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchServices.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchServices.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Failed to fetch services';
      })

      // Add Service
      .addCase(addService.pending, (state) => {
        state.mutationLoading = true;
        state.error = null;
      })
      .addCase(addService.fulfilled, (state, action) => {
        state.mutationLoading = false;
        state.items.push(action.payload);
      })
      .addCase(addService.rejected, (state, action) => {
        state.mutationLoading = false;
        state.error = action.payload || 'Failed to add service';
      })

      // Update Service
      .addCase(updateService.pending, (state) => {
        state.mutationLoading = true;
        state.error = null;
      })
      .addCase(updateService.fulfilled, (state, action) => {
        state.mutationLoading = false;
        const index = state.items.findIndex(
          (item) => String(item.id) === String(action.payload.id)
        );
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      .addCase(updateService.rejected, (state, action) => {
        state.mutationLoading = false;
        state.error = action.payload || 'Failed to update service';
      })

      // Delete Service
      .addCase(deleteService.pending, (state) => {
        state.mutationLoading = true;
        state.error = null;
      })
      .addCase(deleteService.fulfilled, (state, action) => {
        state.mutationLoading = false;
        state.items = state.items.filter(
          (item) => String(item.id) !== String(action.payload)
        );
      })
      .addCase(deleteService.rejected, (state, action) => {
        state.mutationLoading = false;
        state.error = action.payload || 'Failed to delete service';
      });
  },
});

export default servicesSlice.reducer;
