import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchBookings,
  updateBooking,
  createBookingActivity,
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

  const handleMarkCompleted = async (bookingId) => {
    if (updateLoading) return;
    const confirmed = await window.showAppConfirm('Mark this booking as Completed?');
    if (!confirmed) return;

    try {
      await dispatch(
        updateBooking({ id: bookingId, updates: { bookingStatus: 'Completed' } })
      ).unwrap();
      window.showAppToast('Booking marked as Completed', 'success');
    } catch (err) {
      console.error('Error marking booking completed:', err);
      window.showAppToast('Failed to update booking status', 'error');
    }
  };

  const handleCancelBooking = async (booking) => {
    if (updateLoading) return;
    const confirmed = await window.showAppConfirm('Are you sure you want to cancel this booking?');
    if (!confirmed) return;

    try {
      const removedAt = new Date().toISOString();
      await dispatch(
        updateBooking({
          id: booking.id,
          updates: {
            bookingStatus: 'Cancelled',
            isRemoved: true,
            removedAt: removedAt,
          },
        })
      ).unwrap();

      try {
        await dispatch(
          createBookingActivity({
            id: 'ACT-' + Date.now(),
            type: 'Removed',
            bookingId: booking.id,
            customerName: booking.name || 'Customer',
            customerEmail: booking.email,
            services: booking.services || [],
            bookingDate: booking.date,
            bookingTime: booking.time,
            total: booking.total,
            activityAt: removedAt,
            status: 'Removed',
          })
        ).unwrap();
      } catch (actErr) {
        console.error('Failed to save removed booking activity', actErr);
      }

      window.showAppToast('Booking cancelled successfully', 'success');
    } catch (err) {
      console.error('Error cancelling booking:', err);
      window.showAppToast('Failed to cancel booking', 'error');
    }
  };

  const getPaymentBreakdown = (booking) => {
    const totalAmount = Number(booking.total) || 0;
    const autoPaymentStatus = getAutomaticPaymentStatus(booking);
    let paidAmount = 0;

    if (booking.amountPaid !== undefined && booking.amountPaid !== null && !Number.isNaN(Number(booking.amountPaid))) {
      paidAmount = Number(booking.amountPaid);
    } else if (booking.balanceRemaining !== undefined && booking.balanceRemaining !== null && !Number.isNaN(Number(booking.balanceRemaining))) {
      paidAmount = totalAmount - Number(booking.balanceRemaining);
    } else if (autoPaymentStatus === 'Paid') {
      paidAmount = totalAmount;
    }

    const remainingAmount = Math.max(0, totalAmount - paidAmount);
    return { totalAmount, paidAmount, remainingAmount, autoPaymentStatus };
  };

  const formatCreatedAt = (timestamp) => {
    if (!timestamp) return 'Not Available';
    try {
      return new Date(timestamp).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch (e) {
      return timestamp;
    }
  };

  const handleSendReminder = async (booking) => {
    if (updateLoading) return;
    if (
      booking.isRemoved ||
      booking.bookingStatus === 'Cancelled' ||
      booking.bookingStatus === 'Completed' ||
      booking.bookingStatus === 'Pending'
    ) {
      return;
    }

    const { remainingAmount, autoPaymentStatus } = getPaymentBreakdown(booking);
    if (autoPaymentStatus !== 'Partially Paid' || remainingAmount <= 0) {
      return;
    }

    try {
      const reminderPayload = {
        sent: true,
        amount: remainingAmount,
        message: `Payment Reminder: Your booking has a remaining balance of ₹${remainingAmount.toLocaleString('en-IN')}. Please complete your payment to avoid any booking issues.`,
        sentAt: new Date().toISOString(),
        resolved: false,
      };

      await dispatch(
        updateBooking({
          id: booking.id,
          updates: { paymentReminder: reminderPayload },
        })
      ).unwrap();

      window.showAppToast(`Payment reminder sent to ${booking.name || 'customer'}`, 'success');
    } catch (err) {
      console.error('Error sending payment reminder:', err);
      window.showAppToast('Failed to send payment reminder', 'error');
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
                        const { totalAmount, paidAmount, remainingAmount, autoPaymentStatus } = getPaymentBreakdown(booking);
                        const paymentBadgeClass = autoPaymentStatus.toLowerCase().split(' ').filter(Boolean).join('-');
                        const autoBookingStatus = getAutomaticBookingStatus(booking);
                        const bookingBadgeClass = autoBookingStatus.toLowerCase().split(' ').filter(Boolean).join('-');
                        const canSendReminder =
                          autoPaymentStatus === 'Partially Paid' &&
                          remainingAmount > 0 &&
                          !booking.isRemoved &&
                          autoBookingStatus !== 'Pending' &&
                          autoBookingStatus !== 'Completed' &&
                          autoBookingStatus !== 'Cancelled';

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
                              <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)', marginBottom: '4px' }}>
                                <strong>Created:</strong> {formatCreatedAt(booking.createdAt || booking.bookedAt)}
                              </div>
                              <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                                Appointment: {booking.date}
                              </div>
                              <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>⏱ {booking.time}</span>
                            </td>
                            <td>
                              <div style={{ fontSize: '0.82rem', lineHeight: 1.5, whiteSpace: 'nowrap' }}>
                                <div>Total: <strong style={{ color: 'var(--color-gold)' }}>₹{totalAmount.toLocaleString('en-IN')}</strong></div>
                                <div style={{ color: '#2e7d32' }}>Paid: <strong>₹{paidAmount.toLocaleString('en-IN')}</strong></div>
                                <div style={{ color: remainingAmount > 0 ? '#c0392b' : 'var(--color-text-muted)' }}>
                                  Remaining: <strong>₹{remainingAmount.toLocaleString('en-IN')}</strong>
                                </div>
                              </div>
                            </td>
                            <td>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-start' }}>
                                <span className={`admin-badge ${paymentBadgeClass}`}>
                                  {autoPaymentStatus}
                                </span>
                                {canSendReminder && (
                                  <button
                                    type="button"
                                    className="admin-action-btn reminder"
                                    disabled={updateLoading}
                                    onClick={() => handleSendReminder(booking)}
                                  >
                                    <i className="fa-solid fa-bell"></i> Send Payment Reminder
                                  </button>
                                )}
                                {canSendReminder && booking.paymentReminder && booking.paymentReminder.sent && !booking.paymentReminder.resolved && (
                                  <span style={{ fontSize: '0.72rem', color: '#d35400', fontWeight: 600 }}>
                                    Reminder sent
                                  </span>
                                )}
                              </div>
                            </td>
                            <td>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-start' }}>
                                <span className={`admin-badge ${bookingBadgeClass}`}>
                                  {autoBookingStatus}
                                </span>
                                {autoBookingStatus === 'Pending' && (
                                  <span style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>
                                    Awaiting 50% payment
                                  </span>
                                )}
                                <div className="admin-booking-actions">
                                  {(autoBookingStatus === 'Confirmed' || autoBookingStatus === 'Upcoming') && (
                                    <button
                                      type="button"
                                      className="admin-action-btn complete"
                                      disabled={updateLoading}
                                      onClick={() => handleMarkCompleted(booking.id)}
                                    >
                                      <i className="fa-solid fa-check"></i> Mark Completed
                                    </button>
                                  )}
                                  {(autoBookingStatus === 'Pending' || autoPaymentStatus === 'Unpaid') &&
                                    autoBookingStatus !== 'Completed' &&
                                    autoBookingStatus !== 'Cancelled' && (
                                    <button
                                      type="button"
                                      className="admin-action-btn cancel"
                                      disabled={updateLoading}
                                      onClick={() => handleCancelBooking(booking)}
                                    >
                                      <i className="fa-solid fa-xmark"></i> Cancel
                                    </button>
                                  )}
                                </div>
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
