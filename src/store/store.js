import { configureStore } from '@reduxjs/toolkit';
import servicesReducer from './slices/servicesSlice.js';
import packagesReducer from './slices/packagesSlice.js';
import bookingReducer from './slices/bookingSlice.js';
import authReducer from './slices/authSlice.js';
import usersReducer from './slices/usersSlice.js';
import feedbacksReducer from './slices/feedbacksSlice.js';

export const store = configureStore({
  reducer: {
    services: servicesReducer,
    packages: packagesReducer,
    booking: bookingReducer,
    auth: authReducer,
    users: usersReducer,
    feedbacks: feedbacksReducer,
  },
});

export default store;
