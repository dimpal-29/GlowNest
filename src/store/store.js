import { configureStore } from '@reduxjs/toolkit';
import servicesReducer from './slices/servicesSlice.js';
import packagesReducer from './slices/packagesSlice.js';
import bookingReducer from './slices/bookingSlice.js';

export const store = configureStore({
  reducer: {
    services: servicesReducer,
    packages: packagesReducer,
    booking: bookingReducer,
  },
});

export default store;
