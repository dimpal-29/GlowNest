import { configureStore } from '@reduxjs/toolkit';
import servicesReducer from './slices/servicesSlice.js';
import packagesReducer from './slices/packagesSlice.js';
import bookingReducer from './slices/bookingSlice.js';
import authReducer from './slices/authSlice.js';

export const store = configureStore({
  reducer: {
    services: servicesReducer,
    packages: packagesReducer,
    booking: bookingReducer,
    auth: authReducer,
  },
});

export default store;
