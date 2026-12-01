import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { api } from '../../api';

// Helper: Password ko SHA-256 mein hash karne ke liye (existing Login/Register logic)
async function hashPassword(pw) {
  const encoder = new TextEncoder();
  const data = encoder.encode(pw);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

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

// Helper: Page refresh par localStorage se auth state load karne ke liye
function getInitialAuthState() {
  const hasLoginFlag = localStorage.getItem('glowNest_isLoggedIn') === 'true';
  const hasUserEmail = !!localStorage.getItem('glowNest_userEmail');
  const currentUserRaw = localStorage.getItem('glowNest_currentUser');

  if (hasLoginFlag && hasUserEmail && currentUserRaw) {
    try {
      const user = JSON.parse(currentUserRaw);
      return {
        user: user,
        isLoggedIn: true,
      };
    } catch (e) {
      return {
        user: null,
        isLoggedIn: false,
      };
    }
  }

  return {
    user: null,
    isLoggedIn: false,
  };
}

// 1. Login Thunk: Normalized email + hashed password verify karega
export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const users = await api.get('/users');
      const hashedInputPassword = await hashPassword(password);
      const matchedUser = users.find(
        (u) => u.email.toLowerCase() === normalizedEmail && u.password === hashedInputPassword
      );

      if (!matchedUser) {
        return rejectWithValue('Invalid email or password');
      }

      const currentUser = {
        firstName: matchedUser.firstName,
        lastName: matchedUser.lastName,
        email: normalizedEmail,
        phone: matchedUser.phone || '',
      };

      localStorage.setItem('glowNest_isLoggedIn', 'true');
      localStorage.setItem('glowNest_userEmail', normalizedEmail);
      localStorage.setItem('glowNest_currentUser', JSON.stringify(currentUser));

      return currentUser;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, 'Failed to connect to server. Please try again later.')
      );
    }
  }
);

// 2. Register Thunk: Normalized email se duplicate check + save karega
export const registerUser = createAsyncThunk(
  'auth/registerUser',
  async ({ firstName, lastName, email, phone, password }, { rejectWithValue }) => {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const users = await api.get('/users');
      const exists = users.some((u) => u.email.toLowerCase() === normalizedEmail);

      if (exists) {
        return rejectWithValue('User already registered with this email');
      }

      const hashedPassword = await hashPassword(password);
      const createdUser = await api.post('/users', {
        firstName,
        lastName,
        email: normalizedEmail,
        phone,
        password: hashedPassword,
      });

      return createdUser;
    } catch (error) {
      return rejectWithValue(
        getErrorMessage(error, 'Failed to register. Please try again later.')
      );
    }
  }
);

const initialAuth = getInitialAuthState();

const initialState = {
  user: initialAuth.user,
  isLoggedIn: initialAuth.isLoggedIn,
  loginLoading: false,
  registerLoading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logoutUser: (state) => {
      state.user = null;
      state.isLoggedIn = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginUser.pending, (state) => {
        state.loginLoading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loginLoading = false;
        state.user = action.payload;
        state.isLoggedIn = true;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loginLoading = false;
        state.error = action.payload || 'Invalid email or password';
      })

      // Register
      .addCase(registerUser.pending, (state) => {
        state.registerLoading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state) => {
        state.registerLoading = false;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.registerLoading = false;
        state.error = action.payload || 'Failed to register. Please try again later.';
      });
  },
});

export const { logoutUser } = authSlice.actions;
export default authSlice.reducer;
