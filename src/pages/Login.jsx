import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { loginUser } from '../store/slices/authSlice.js';
import '../css/auth.css';

export default function Login() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { loginLoading } = useSelector((state) => state.auth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState({ text: '', isError: false, visible: false });

  function showInlineMessage(text, isError = false) {
    setMessage({ text, isError, visible: true });
  }

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password;

    if (!trimmedEmail || !trimmedPassword) {
      showInlineMessage('Please enter both email and password', true);
      return;
    }

    try {
      await dispatch(loginUser({ email: trimmedEmail, password: trimmedPassword })).unwrap();
      showInlineMessage('Login successful! Redirecting to home page...');

      setTimeout(() => {
        const redirectTo = localStorage.getItem('glowNest_redirectAfterLogin') || '/';
        localStorage.removeItem('glowNest_redirectAfterLogin');
        navigate(redirectTo);
      }, 1000);
    } catch (errMessage) {
      showInlineMessage(errMessage, true);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Welcome Back</h2>
          <p>Please enter your credentials to login</p>
        </div>

        {message.visible && (
          <div
            className="auth-success-msg"
            style={{
              display: 'block',
              backgroundColor: message.isError ? '#fee2e2' : '#d1fae5',
              color: message.isError ? '#dc2626' : '#059669',
              padding: '12px 16px',
              borderRadius: '8px',
              marginTop: '16px',
              border: message.isError ? '1px solid #fecaca' : '1px solid #a7f3d0'
            }}
          >
            {message.text}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email Address</label>
            <div className="input-container">
              <span className="input-icon"><i className="fa-solid fa-envelope"></i></span>
              <input
                type="email"
                className="form-input"
                id="loginEmail"
                placeholder="name@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Password</label>
            <div className="input-container">
              <span className="input-icon"><i className="fa-solid fa-lock"></i></span>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-input has-password-toggle"
                id="loginPass"
                placeholder="••••••••"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-auth" disabled={loginLoading}>Login</button>
        </form>

        <div className="auth-footer">
          <p>Don't have an account? <Link to="/register">Create One</Link></p>
        </div>
      </div>
    </main>
  );
}
