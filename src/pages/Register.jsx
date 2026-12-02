import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { registerUser } from '../store/slices/authSlice.js';
import '../css/auth.css';

export default function Register() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { registerLoading } = useSelector((state) => state.auth);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState({ text: '', isError: false, visible: false });

  function showInlineMessage(text, isError = false) {
    setMessage({ text, isError, visible: true });
  }

  function hasWhitespace(str) {
    return str.split('').some((c) => c === ' ' || c === '\t' || c === '\n' || c === '\r');
  }

  function validateEmail(em) {
    if (hasWhitespace(em)) return false;
    const atIndex = em.indexOf('@');
    if (atIndex <= 0 || atIndex !== em.lastIndexOf('@')) return false;
    const domain = em.slice(atIndex + 1);
    const dotIndex = domain.indexOf('.');
    return dotIndex > 0 && dotIndex < domain.length - 1;
  }

  function validatePhone(ph) {
    const noSpaces = ph.split('').filter((c) => c !== ' ').join('');
    if (noSpaces.length !== 10) return false;
    const isDigit = (c) => c >= '0' && c <= '9';
    if (!noSpaces.split('').every(isDigit)) return false;
    return noSpaces[0] >= '6' && noSpaces[0] <= '9';
  }

  const handleSubmit = async (e) => {
    e.preventDefault();

    const fName = firstName.trim();
    const lName = lastName.trim();
    const em = email.trim().toLowerCase();
    const ph = phone.trim();
    const pw = password;

    if (!fName || !lName || !em || !ph || !pw) {
      showInlineMessage('All fields are required', true);
      return;
    }

    if (!validateEmail(em)) {
      showInlineMessage('Please enter a valid email address', true);
      return;
    }

    if (!validatePhone(ph)) {
      showInlineMessage('Please enter a valid 10-digit Indian mobile number', true);
      return;
    }

    if (pw.length < 6) {
      showInlineMessage('Password must be at least 6 characters', true);
      return;
    }

    try {
      await dispatch(
        registerUser({
          firstName: fName,
          lastName: lName,
          email: em,
          phone: ph,
          password: pw,
        })
      ).unwrap();
    } catch (errMessage) {
      showInlineMessage(errMessage, true);
      return;
    }

    showInlineMessage('Account created successfully! Redirecting to login...');

    // Reset form
    setFirstName('');
    setLastName('');
    setEmail('');
    setPhone('');
    setPassword('');

    setTimeout(() => {
      navigate('/login');
    }, 1000);
  };

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Join GlowNest</h2>
          <p>Create an account to manage your beauty bookings</p>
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
          <div className="form-row">
            <div className="form-group">
              <label>First Name</label>
              <input
                type="text"
                className="form-input no-icon-input"
                id="regFirstName"
                placeholder="Jane"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Last Name</label>
              <input
                type="text"
                className="form-input no-icon-input"
                id="regLastName"
                placeholder="Doe"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Email Address</label>
            <div className="input-container">
              <span className="input-icon"><i className="fa-solid fa-envelope"></i></span>
              <input
                type="email"
                className="form-input"
                id="regEmail"
                placeholder="jane@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Phone Number</label>
            <div className="input-container">
              <span className="input-icon"><i className="fa-solid fa-phone"></i></span>
              <input
                type="tel"
                className="form-input"
                id="regPhone"
                placeholder="10-digit mobile number"
                maxLength="10"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value.split('').filter((c) => c >= '0' && c <= '9').join(''))}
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
                id="regPass"
                placeholder="Minimum 6 characters"
                minLength="6"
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

          <button type="submit" className="btn btn-primary btn-auth" disabled={registerLoading}>Register</button>
        </form>

        <div className="auth-footer">
          <p>Already have an account? <Link to="/login">Login</Link></p>
        </div>
      </div>
    </main>
  );
}
