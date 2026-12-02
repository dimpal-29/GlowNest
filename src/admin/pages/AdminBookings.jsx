import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchBookings,
  updateBooking,
  getAutomaticPaymentStatus,
  getAutomaticBookingStatus,
} from '../../store/slices/bookingSlice.js';
import AdminSidebar from '../components/AdminSidebar.jsx';
import AdminNavbar from '../components/AdminNavbar.jsx';
import '../css/admin.css';

export default function AdminBookings() {
  const dispatch = useDispatch();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { items: allBookings, fetchLoading: loading, updateLoading, error } = useSelector((state) => state.booking);

  useEffect(() => {
    dispatch(fetchBookings());
  }, [dispatch]);

  const bookings = allBookings
    .filter((b) => !b.isRemoved && b.bookingStatus !== 'Cancelled')
    .sort((a, b) => new Date(b.bookedAt) - new Date(a.bookedAt));

  const handleConfirmBooking = async (bookingId) => {
    if (updateLoading) return;
    try {
      await dispatch(
        updateBooking({ id: bookingId, updates: { bookingStatus: 'Confirmed' } })
      ).unwrap();
      window.showAppToast('Booking status updated to Confirmed', 'success');
    } catch (err) {
      console.error('Error confirming booking:', err);
      window.showAppToast('Failed to confirm booking', 'error');
    }
  };

  return (
    <div className="admin-layout">
      <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="admin-main">
        <AdminNavbar title="Bookings Management" onToggleSidebar={() => setSidebarOpen(true)} />

        <div className="admin-content">
          <div className="admin-card">
            <div className="admin-card-header">
              <h3>All Client Appointments</h3>
            </div>

            <div className="admin-card-body">
              {loading && bookings.length === 0 ? (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '30vh', fontSize: '1.1rem', color: 'var(--color-primary)' }}>
                  <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: '10px' }}></i> Loading Bookings...
                </div>
              ) : error && bookings.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#dc2626' }}>
                  <p>{error}</p>
                  <button className="btn btn-primary" onClick={() => dispatch(fetchBookings())}>Retry</button>
                </div>
              ) : bookings.length === 0 ? (
                <p style={{ textAlign: 'center', color: 'var(--color-text-muted)' }}>No bookings found yet.</p>
              ) : (
                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Booking ID</th>
                        <th>Client Details</th>
                        <th>Booked Services</th>
                        <th>Date & Time</th>
                        <th>Total</th>
                        <th>Payment Status</th>
                        <th>Booking Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.map((booking) => {
                        const autoPaymentStatus = getAutomaticPaymentStatus(booking);
                        const paymentBadgeClass = autoPaymentStatus.toLowerCase().replace(/\s+/g, '-');
                        const autoBookingStatus = getAutomaticBookingStatus(booking);
                        const bookingBadgeClass = autoBookingStatus.toLowerCase().replace(/\s+/g, '-');

                        return (
                          <tr key={booking.id}>
                            <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: '0.85rem', color: 'var(--color-primary)' }}>
                              {booking.id}
                            </td>
                            <td>
                              <div style={{ fontWeight: 600, color: 'var(--color-secondary)' }}>{booking.name}</div>
                              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-light)' }}><i className="fa-solid fa-envelope" style={{ marginRight: '4px' }}></i>{booking.email}</div>
                              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-light)' }}><i className="fa-solid fa-phone" style={{ marginRight: '4px' }}></i>{booking.phone}</div>
                            </td>
                            <td>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', maxWidth: '240px' }}>
                                {booking.services && booking.services.map((svc, i) => (
                                  <div key={i} style={{ fontSize: '0.85rem', display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                                    <span style={{ color: 'var(--color-text-light)' }}>• {svc.name}</span>
                                    <span style={{ fontWeight: 500, color: 'var(--color-text-muted)' }}>₹{svc.price}</span>
                                  </div>
                                ))}
                              </div>
                            </td>
                            <td>
                              <div style={{ fontWeight: 500 }}>{booking.date}</div>
                              <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>⏱ {booking.time}</span>
                            </td>
                            <td>
                              <strong style={{ color: 'var(--color-gold)', fontSize: '1rem' }}>₹{booking.total}</strong>
                            </td>
                            <td>
                              <span className={`admin-badge ${paymentBadgeClass}`}>
                                {autoPaymentStatus}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-start' }}>
                                <span className={`admin-badge ${bookingBadgeClass}`}>
                                  {autoBookingStatus}
                                </span>
                                {autoBookingStatus === 'Pending' && (
                                  <button
                                    type="button"
                                    className="btn btn-primary"
                                    style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                                    disabled={updateLoading}
                                    onClick={() => handleConfirmBooking(booking.id)}
                                  >
                                    Confirm
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
