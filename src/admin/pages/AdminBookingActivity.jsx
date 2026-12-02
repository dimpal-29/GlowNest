import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchBookingActivities } from '../../store/slices/bookingSlice.js';
import AdminSidebar from '../components/AdminSidebar.jsx';
import AdminNavbar from '../components/AdminNavbar.jsx';
import '../css/admin.css';

export default function AdminBookingActivity() {
  const dispatch = useDispatch();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { activities, activitiesLoading, error } = useSelector((state) => state.booking);

  useEffect(() => {
    dispatch(fetchBookingActivities());
  }, [dispatch]);

  const sortedActivities = [...activities].sort(
    (a, b) => new Date(b.activityAt) - new Date(a.activityAt)
  );

  const removedActivities = sortedActivities.filter((item) => item.type === 'Removed');
  const editedActivities = sortedActivities.filter((item) => item.type === 'Edited');
  const recentActivities = sortedActivities.slice(0, 10);

  const formatDateTime = (isoString) => {
    if (!isoString) return '—';
    try {
      return new Date(isoString).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch (e) {
      return isoString;
    }
  };

  const formatServices = (services) => {
    if (!Array.isArray(services) || services.length === 0) return '—';
    return services.map((s) => `${s.name} (₹${s.price})`).join(', ');
  };

  return (
    <div className="admin-layout">
      <AdminSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="admin-main">
        <AdminNavbar title="Booking Activity" onToggleSidebar={() => setSidebarOpen(true)} />

        <div className="admin-content">
          {activitiesLoading && activities.length === 0 ? (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '40vh', fontSize: '1.1rem', color: 'var(--color-primary)', fontWeight: 600 }}>
              <i className="fa-solid fa-spinner fa-spin" style={{ marginRight: '10px' }}></i> Loading Booking Activity...
            </div>
          ) : error && activities.length === 0 ? (
            <div className="admin-card">
              <div className="admin-card-body" style={{ textAlign: 'center', padding: '2rem', color: '#dc2626' }}>
                <p>{error}</p>
                <button className="btn btn-primary" onClick={() => dispatch(fetchBookingActivities())}>
                  Retry
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Activity Summary Stats */}
              <div className="admin-stats-grid">
                <div className="admin-stat-card">
                  <div className="admin-stat-info">
                    <span className="admin-stat-label">Removed Bookings</span>
                    <strong className="admin-stat-value">{removedActivities.length}</strong>
                  </div>
                  <div className="admin-stat-icon bookings" style={{ background: 'rgba(231, 76, 60, 0.12)', color: '#e74c3c' }}>
                    <i className="fa-solid fa-trash-can"></i>
                  </div>
                </div>

                <div className="admin-stat-card">
                  <div className="admin-stat-info">
                    <span className="admin-stat-label">Edited Bookings</span>
                    <strong className="admin-stat-value">{editedActivities.length}</strong>
                  </div>
                  <div className="admin-stat-icon services" style={{ background: 'rgba(243, 156, 18, 0.12)', color: '#d97706' }}>
                    <i className="fa-solid fa-pen-to-square"></i>
                  </div>
                </div>

                <div className="admin-stat-card">
                  <div className="admin-stat-info">
                    <span className="admin-stat-label">Total Activities</span>
                    <strong className="admin-stat-value">{sortedActivities.length}</strong>
                  </div>
                  <div className="admin-stat-icon users">
                    <i className="fa-solid fa-clock-rotate-left"></i>
                  </div>
                </div>
              </div>

              {/* A. Removed Bookings */}
              <div className="admin-card" style={{ marginBottom: '24px' }}>
                <div className="admin-card-header">
                  <h3>Removed Bookings ({removedActivities.length})</h3>
                </div>
                <div className="admin-card-body">
                  {removedActivities.length === 0 ? (
                    <p style={{ textAlign: 'center', color: 'var(--color-text-muted)' }}>No removed bookings recorded yet.</p>
                  ) : (
                    <div className="admin-table-wrapper">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Booking ID</th>
                            <th>Customer</th>
                            <th>Service / Package Details</th>
                            <th>Booking Date</th>
                            <th>Removal Date & Time</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {removedActivities.map((item) => (
                            <tr key={item.id}>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: '0.85rem', color: 'var(--color-primary)' }}>
                                {item.bookingId}
                              </td>
                              <td>
                                <div style={{ fontWeight: 600, color: 'var(--color-secondary)' }}>{item.customerName}</div>
                                <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{item.customerEmail}</div>
                              </td>
                              <td>
                                <div style={{ fontSize: '0.85rem' }}>{formatServices(item.services)}</div>
                                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-gold)', marginTop: '4px' }}>
                                  Total: ₹{item.total}
                                </div>
                              </td>
                              <td>
                                <div>{item.bookingDate}</div>
                                <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>⏱ {item.bookingTime}</span>
                              </td>
                              <td style={{ fontSize: '0.85rem', color: 'var(--color-text-light)' }}>
                                {formatDateTime(item.activityAt)}
                              </td>
                              <td>
                                <span className="admin-badge cancelled">{item.status || 'Removed'}</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* B. Edited Bookings */}
              <div className="admin-card" style={{ marginBottom: '24px' }}>
                <div className="admin-card-header">
                  <h3>Edited Bookings ({editedActivities.length})</h3>
                </div>
                <div className="admin-card-body">
                  {editedActivities.length === 0 ? (
                    <p style={{ textAlign: 'center', color: 'var(--color-text-muted)' }}>No edited bookings recorded yet.</p>
                  ) : (
                    <div className="admin-table-wrapper">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Booking ID</th>
                            <th>Customer</th>
                            <th>Previous Details</th>
                            <th>Updated Details</th>
                            <th>Edit Date & Time</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {editedActivities.map((item) => (
                            <tr key={item.id}>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: '0.85rem', color: 'var(--color-primary)' }}>
                                {item.bookingId}
                              </td>
                              <td>
                                <div style={{ fontWeight: 600, color: 'var(--color-secondary)' }}>{item.customerName}</div>
                                <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{item.customerEmail}</div>
                              </td>
                              <td>
                                {item.previousDetails ? (
                                  <div style={{ fontSize: '0.82rem' }}>
                                    <div><strong>Services:</strong> {formatServices(item.previousDetails.services)}</div>
                                    <div><strong>Date:</strong> {item.previousDetails.date} ({item.previousDetails.time})</div>
                                    <div><strong>Total:</strong> ₹{item.previousDetails.total}</div>
                                  </div>
                                ) : '—'}
                              </td>
                              <td>
                                {item.updatedDetails ? (
                                  <div style={{ fontSize: '0.82rem' }}>
                                    <div><strong>Services:</strong> {formatServices(item.updatedDetails.services)}</div>
                                    <div><strong>Date:</strong> {item.updatedDetails.date} ({item.updatedDetails.time})</div>
                                    <div><strong>Total:</strong> ₹{item.updatedDetails.total}</div>
                                  </div>
                                ) : '—'}
                              </td>
                              <td style={{ fontSize: '0.85rem', color: 'var(--color-text-light)' }}>
                                {formatDateTime(item.activityAt)}
                              </td>
                              <td>
                                <span className="admin-badge pending">{item.status || 'Edited'}</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* C. Recent Activity */}
              <div className="admin-card">
                <div className="admin-card-header">
                  <h3>Recent Activity</h3>
                </div>
                <div className="admin-card-body">
                  {recentActivities.length === 0 ? (
                    <p style={{ textAlign: 'center', color: 'var(--color-text-muted)' }}>No booking activity recorded yet.</p>
                  ) : (
                    <div className="admin-table-wrapper">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Type</th>
                            <th>Booking ID</th>
                            <th>Customer</th>
                            <th>Summary</th>
                            <th>Activity Date & Time</th>
                          </tr>
                        </thead>
                        <tbody>
                          {recentActivities.map((item) => (
                            <tr key={item.id}>
                              <td>
                                <span className={`admin-badge ${item.type === 'Removed' ? 'cancelled' : 'pending'}`}>
                                  {item.status || item.type}
                                </span>
                              </td>
                              <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: '0.85rem', color: 'var(--color-primary)' }}>
                                {item.bookingId}
                              </td>
                              <td>
                                <div style={{ fontWeight: 600, color: 'var(--color-secondary)' }}>{item.customerName}</div>
                                <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>{item.customerEmail}</div>
                              </td>
                              <td style={{ fontSize: '0.85rem' }}>
                                {item.type === 'Removed'
                                  ? `Removed booking for ${item.bookingDate} (${item.bookingTime})`
                                  : `Updated to ${item.updatedDetails?.date || ''} (${item.updatedDetails?.time || ''}) - ₹${item.updatedDetails?.total ?? ''}`}
                              </td>
                              <td style={{ fontSize: '0.85rem', color: 'var(--color-text-light)' }}>
                                {formatDateTime(item.activityAt)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
