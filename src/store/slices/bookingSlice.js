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

// 4. Booking update ya cancel karne ke liye (MyBooking & AdminBookings page ke liye)
export const updateBooking = createAsyncThunk(
  'booking/updateBooking',
  async ({ id, updates }, { rejectWithValue }) => {
    try {
      const data = await api.patch(`/bookings/${id}`, updates);
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to update booking'));
    }
  }
);

// 5. Booking activity history fetch karne ke liye (Admin Panel ke liye)
export const fetchBookingActivities = createAsyncThunk(
  'booking/fetchBookingActivities',
  async (_, { rejectWithValue }) => {
    try {
      const data = await api.get('/bookingActivities');
      if (Array.isArray(data)) {
        return data;
      }
      return [];
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to fetch booking activities'));
    }
  }
);

// 6. Naya booking activity record save karne ke liye (Removed / Edited)
export const createBookingActivity = createAsyncThunk(
  'booking/createBookingActivity',
  async (activityData, { rejectWithValue }) => {
    try {
      const data = await api.post('/bookingActivities', activityData);
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Failed to save booking activity'));
    }
  }
);

const initialState = {
  items: [],
  activities: [],
  currentBooking: null,
  fetchLoading: false,
  createLoading: false,
  paymentLoading: false,
  updateLoading: false,
  activitiesLoading: false,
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
      })

      // Update Booking (Edit / Cancel)
      .addCase(updateBooking.pending, (state) => {
        state.updateLoading = true;
        state.error = null;
      })
      .addCase(updateBooking.fulfilled, (state, action) => {
        state.updateLoading = false;
        const updatedBooking = action.payload;
        const index = state.items.findIndex(
          (item) => String(item.id) === String(updatedBooking.id)
        );
        if (index !== -1) {
          state.items[index] = updatedBooking;
        }
        if (
          state.currentBooking &&
          String(state.currentBooking.id) === String(updatedBooking.id)
        ) {
          state.currentBooking = updatedBooking;
        }
      })
      .addCase(updateBooking.rejected, (state, action) => {
        state.updateLoading = false;
        state.error = action.payload || 'Failed to update booking';
      })

      // Fetch Booking Activities
      .addCase(fetchBookingActivities.pending, (state) => {
        state.activitiesLoading = true;
        state.error = null;
      })
      .addCase(fetchBookingActivities.fulfilled, (state, action) => {
        state.activitiesLoading = false;
        state.activities = action.payload;
      })
      .addCase(fetchBookingActivities.rejected, (state, action) => {
        state.activitiesLoading = false;
        state.error = action.payload || 'Failed to fetch booking activities';
      })

      // Create Booking Activity
      .addCase(createBookingActivity.fulfilled, (state, action) => {
        state.activities.unshift(action.payload);
      });
  },
});

export const { setCurrentBooking } = bookingSlice.actions;

// Pure helper: Automatic Payment Status calculation
export function getAutomaticPaymentStatus(booking) {
  const totalAmount = Number(booking.total) || 0;
  let paidAmount = 0;

  if (
    booking.amountPaid !== undefined &&
    booking.amountPaid !== null &&
    !Number.isNaN(Number(booking.amountPaid))
  ) {
    paidAmount = Number(booking.amountPaid);
  } else if (
    booking.balanceRemaining !== undefined &&
    booking.balanceRemaining !== null &&
    !Number.isNaN(Number(booking.balanceRemaining))
  ) {
    paidAmount = totalAmount - Number(booking.balanceRemaining);
  } else {
    if (booking.paymentStatus === 'Paid') {
      return 'Paid';
    } else if (booking.paymentStatus === 'Partially Paid' || booking.paymentStatus === 'Partial') {
      return 'Partially Paid';
    }
    return 'Unpaid';
  }

  if (paidAmount <= 0) {
    return 'Unpaid';
  } else if (paidAmount > 0 && paidAmount < totalAmount) {
    return 'Partially Paid';
  }
  return 'Paid';
}

// Pure helper: Automatic Booking Status calculation
export function getAutomaticBookingStatus(booking) {
  if (booking.isRemoved || booking.bookingStatus === 'Cancelled') {
    return 'Cancelled';
  }
  if (booking.bookingStatus === 'Completed') {
    return 'Completed';
  }
  if (booking.bookingStatus === 'Pending') {
    return 'Pending';
  }
  if (booking.date && booking.time) {
    const bookingDateTime = new Date(booking.date + ' ' + booking.time);
    if (!Number.isNaN(bookingDateTime.getTime()) && bookingDateTime > new Date()) {
      return 'Upcoming';
    }
  }
  return 'Confirmed';
}

export default bookingSlice.reducer;
