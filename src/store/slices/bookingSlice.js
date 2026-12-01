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

// 1. Saari bookings fetch karne ke liye (slot availability & checkout ke liye)
export const fetchBookings = createAsyncThunk(
  'booking/fetchBookings',
  async (_, { rejectWithValue }) => {
    try {
      const data = await api.get('/bookings');
      if (Array.isArray(data)) {
        return data;
      }
      return [];
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to fetch bookings'));
    }
  }
);

// 2. Nayi booking create karne ke liye
export const createBooking = createAsyncThunk(
  'booking/createBooking',
  async (bookingData, { rejectWithValue }) => {
    try {
      const data = await api.post('/bookings', bookingData);
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to create booking'));
    }
  }
);

// 3. Checkout par payment update karne ke liye
export const updateBookingPayment = createAsyncThunk(
  'booking/updateBookingPayment',
  async ({ id, paymentData }, { rejectWithValue }) => {
    try {
      const data = await api.patch(`/bookings/${id}`, paymentData);
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to update payment'));
    }
  }
);

const initialState = {
  items: [],
  currentBooking: null,
  fetchLoading: false,
  createLoading: false,
  paymentLoading: false,
  error: null,
};

const bookingSlice = createSlice({
  name: 'booking',
  initialState,
  reducers: {
    setCurrentBooking: (state, action) => {
      state.currentBooking = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Bookings
      .addCase(fetchBookings.pending, (state) => {
        state.fetchLoading = true;
        state.error = null;
      })
      .addCase(fetchBookings.fulfilled, (state, action) => {
        state.fetchLoading = false;
        state.items = action.payload;
      })
      .addCase(fetchBookings.rejected, (state, action) => {
        state.fetchLoading = false;
        state.error = action.payload || 'Failed to fetch bookings';
      })

      // Create Booking
      .addCase(createBooking.pending, (state) => {
        state.createLoading = true;
        state.error = null;
      })
      .addCase(createBooking.fulfilled, (state, action) => {
        state.createLoading = false;
        state.currentBooking = action.payload;
        state.items.push(action.payload);
      })
      .addCase(createBooking.rejected, (state, action) => {
        state.createLoading = false;
        state.error = action.payload || 'Failed to create booking';
      })

      // Update Booking Payment
      .addCase(updateBookingPayment.pending, (state) => {
        state.paymentLoading = true;
        state.error = null;
      })
      .addCase(updateBookingPayment.fulfilled, (state, action) => {
        state.paymentLoading = false;
        state.currentBooking = action.payload;
        const index = state.items.findIndex(
          (item) => String(item.id) === String(action.payload.id)
        );
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      .addCase(updateBookingPayment.rejected, (state, action) => {
        state.paymentLoading = false;
        state.error = action.payload || 'Failed to update payment';
      });
  },
});

export const { setCurrentBooking } = bookingSlice.actions;
export default bookingSlice.reducer;
