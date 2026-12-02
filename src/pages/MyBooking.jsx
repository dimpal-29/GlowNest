import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchBookings,
  updateBooking,
  createBookingActivity,
  getAutomaticPaymentStatus,
} from '../store/slices/bookingSlice.js';
import { fetchServices } from '../store/slices/servicesSlice.js';
import { fetchPackages } from '../store/slices/packagesSlice.js';
import logoImg from '../assets/Logo.png';
import '../css/auth.css';

export default function MyBooking() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isLoggedIn, user } = useSelector((state) => state.auth);
  const { items: allBookingsRaw, fetchLoading, updateLoading, error } = useSelector((state) => state.booking);
  const {
    items: servicesList,
    loading: servicesLoading,
    error: servicesError,
  } = useSelector((state) => state.services);
  const {
    items: packagesList,
    loading: packagesLoading,
    error: packagesError,
  } = useSelector((state) => state.packages);

  const [showEditModal, setShowEditModal] = useState(false);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('9:00 AM');
  const [bookingToEdit, setBookingToEdit] = useState(null);
  const [editServices, setEditServices] = useState([]);
  const [serviceToAdd, setServiceToAdd] = useState('');
  const [invoiceBookingId, setInvoiceBookingId] = useState(null);

  useEffect(() => {
    if (!isLoggedIn || !user || !user.email) {
      navigate('/login');
      return;
    }

    dispatch(fetchServices());
    dispatch(fetchPackages());
    dispatch(fetchBookings());
  }, [dispatch, navigate, isLoggedIn, user]);

  const userEmail = user && user.email ? user.email.toLowerCase() : '';

  const allOptions = [
    ...servicesList.map((s) => ({
      name: s.title,
      price: parseInt(String(s.price).split('').filter(c => c >= '0' && c <= '9').join(''), 10) || 0,
    })),
    ...packagesList.map((p) => ({
      name: p.name,
      price: p.numericPrice,
    })),
  ];

  const now = new Date();
  const twoDaysInMs = 2 * 24 * 60 * 60 * 1000;

  const filteredBookings = allBookingsRaw.filter((b) => {
    try {
      const bookingDateTime = new Date(b.date + ' ' + b.time);
      if (bookingDateTime > now) return true;
      return (now - bookingDateTime) < twoDaysInMs;
    } catch (e) {
      return true;
    }
  });

  const bookings = filteredBookings
    .filter((b) => b.email && b.email.toLowerCase() === userEmail)
    .sort((a, b) => new Date(b.bookedAt) - new Date(a.bookedAt));

  const handleCancelBooking = async (id) => {
    if (updateLoading) return;
    const booking = bookings.find(b => b.id === id);
    if (!booking || booking.bookingStatus === 'Cancelled' || booking.isRemoved) return;

    const bookedAtTime = new Date(booking.bookedAt || (booking.date + ' ' + booking.time));
    const now = new Date();
    const hoursSinceBooking = (now - bookedAtTime) / (1000 * 60 * 60);

    if (hoursSinceBooking > 24) {
      if (window.showAppAlert) window.showAppAlert('Booking modification period has expired.');
      return;
    } else {
      let confirmed = false;
      if (window.showAppConfirm) {
        confirmed = await window.showAppConfirm('Are you sure you want to cancel your booking? Full refund will be processed to your original payment method.');
      } else {
        confirmed = window.confirm('Are you sure you want to cancel your booking? Full refund will be processed to your original payment method.');
      }
      if (!confirmed) return;
    }

    try {
      const removedAt = new Date().toISOString();
      await dispatch(
        updateBooking({
          id,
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
            customerName: booking.name || (user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Customer'),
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

      if (window.showAppToast) window.showAppToast('Booking cancelled successfully', 'success');
    } catch (err) {
      console.error('Failed to cancel booking', err);
      if (window.showAppToast) window.showAppToast('Failed to cancel booking', 'error');
    }
  };

  const openEditModal = (id) => {
    const booking = bookings.find(b => b.id === id);
    if (!booking) return;

    const bookedAtTime = new Date(booking.bookedAt || (booking.date + ' ' + booking.time));
    const now = new Date();
    const hoursSinceBooking = (now - bookedAtTime) / (1000 * 60 * 60);

    if (hoursSinceBooking > 24) {
      if (window.showAppAlert) window.showAppAlert('Booking modification period has expired.');
      return;
    }

    setBookingToEdit(id);
    setEditServices([...booking.services]);
    setServiceToAdd('');
    
    // Parse date
    try {
      const dateParts = booking.date.split(' ');
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const monthIndex = monthNames.indexOf(dateParts[1]);
      const day = parseInt(dateParts[0]);
      const year = parseInt(dateParts[2]);
      if (monthIndex !== -1) {
        const formattedDate = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        setEditDate(formattedDate);
      }
    } catch(e) {}
    
    setEditTime(booking.time);
    setShowEditModal(true);
  };

  const handleConfirmEdit = async () => {
    if (updateLoading) return;
    if (!editDate || !editTime) {
      if (window.showAppAlert) window.showAppAlert('Please select both date and time.');
      return;
    }

    const dateObj = new Date(editDate);
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const formattedDate = `${dateObj.getDate()} ${monthNames[dateObj.getMonth()]} ${dateObj.getFullYear()}`;

    const prevBooking = bookings.find(b => b.id === bookingToEdit);
    if (prevBooking) {
      if (formattedDate !== prevBooking.date || editTime !== prevBooking.time) {
        try {
          const latestBookings = await dispatch(fetchBookings()).unwrap();
          const activeSlotCount = latestBookings.filter(
            (b) =>
              b.date === formattedDate &&
              b.time === editTime &&
              !b.isRemoved &&
              b.bookingStatus !== 'Cancelled' &&
              String(b.id) !== String(prevBooking.id)
          ).length;

          if (activeSlotCount >= 6) {
            if (window.showAppAlert) {
              window.showAppAlert('This time slot is full. Please choose another date or time.');
            }
            return;
          }
        } catch (slotErr) {
          console.error('Failed to check slot availability', slotErr);
          if (window.showAppToast) {
            window.showAppToast('Failed to check slot availability. Please try again.', 'error');
          }
          return;
        }
      }

      const previousDetails = {
        services: prevBooking.services || [],
        date: prevBooking.date,
        time: prevBooking.time,
        total: prevBooking.total,
      };

      const newTotal = editServices.reduce((sum, s) => sum + s.price, 0);
      const amountPaid = prevBooking.amountPaid !== undefined 
        ? prevBooking.amountPaid 
        : (prevBooking.paymentStatus === 'Paid' ? prevBooking.total : prevBooking.total / 2);
      
      let balanceRemaining = newTotal - amountPaid;
      if (balanceRemaining < 0) balanceRemaining = 0;
      
      let newPaymentStatus = prevBooking.paymentStatus;
      if (balanceRemaining > 0) {
        newPaymentStatus = 'Partially Paid';
      } else if (balanceRemaining === 0 && amountPaid > 0) {
        newPaymentStatus = 'Paid';
      }

      const updates = {
        date: formattedDate,
        time: editTime,
        services: editServices,
        total: newTotal,
        amountPaid: amountPaid,
        balanceRemaining: balanceRemaining,
        paymentStatus: newPaymentStatus
      };

      try {
        await dispatch(updateBooking({ id: bookingToEdit, updates })).unwrap();

        try {
          await dispatch(
            createBookingActivity({
              id: 'ACT-' + Date.now(),
              type: 'Edited',
              bookingId: prevBooking.id,
              customerName: prevBooking.name || (user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Customer'),
              customerEmail: prevBooking.email,
              previousDetails: previousDetails,
              updatedDetails: {
                services: editServices,
                date: formattedDate,
                time: editTime,
                total: newTotal,
              },
              activityAt: new Date().toISOString(),
              status: 'Edited',
            })
          ).unwrap();
        } catch (actErr) {
          console.error('Failed to save edited booking activity', actErr);
        }

        setShowEditModal(false);
        setBookingToEdit(null);
        if (window.showAppToast) window.showAppToast('Booking updated successfully', 'success');
      } catch (err) {
        console.error('Failed to update booking', err);
        if (window.showAppToast) window.showAppToast('Failed to update booking', 'error');
      }
    }
  };

  const handlePayRemaining = (id) => {
    navigate(`/checkout?bookingId=${id}`);
  };

  const getStatusDisplay = (b) => {
    const payStatus = b.paymentStatus || 'Pending';
    let payStatusText = payStatus;
    let payStatusColor = '#FF9800';
    const totalAmount = Number(b.total) || 0;
    let paidAmount = 0;
    if (b.amountPaid !== undefined && b.amountPaid !== null && !Number.isNaN(Number(b.amountPaid))) {
      paidAmount = Number(b.amountPaid);
    } else if (b.balanceRemaining !== undefined && b.balanceRemaining !== null && !Number.isNaN(Number(b.balanceRemaining))) {
      paidAmount = totalAmount - Number(b.balanceRemaining);
    } else if (payStatus === 'Paid') {
      paidAmount = totalAmount;
    }

    let actualBalance = Math.max(0, totalAmount - paidAmount);
    if (b.balanceRemaining !== undefined && b.balanceRemaining !== null && !Number.isNaN(Number(b.balanceRemaining))) {
      actualBalance = Number(b.balanceRemaining);
    } else if ((payStatus === 'Partially Paid' || payStatus === 'Partial') && paidAmount === 0) {
      actualBalance = totalAmount / 2;
    }

    const bookStatus = b.bookingStatus || 'Confirmed';
    const now = new Date();
    const isCancelled = bookStatus === 'Cancelled';

    if (isCancelled) {
      if (payStatus === 'Paid' || payStatus === 'Partially Paid' || payStatus === 'Partial') {
        payStatusText = 'Refund in 24 hours';
        payStatusColor = '#FF9800';
      } else {
        payStatusText = '-';
        payStatusColor = '#9E9E9E';
      }
    } else {
      if (payStatus === 'Paid') payStatusColor = '#4CAF50';
      else if (payStatus === 'Partially Paid' || payStatus === 'Partial') {
        payStatusColor = '#2196F3';
        payStatusText = `Partial (₹${actualBalance.toLocaleString('en-IN')} Due)`;
      }
    }

    let bookStatusColor = '#4CAF50';
    if (isCancelled) bookStatusColor = '#E74C3C';
    else if (bookStatus === 'Completed') bookStatusColor = '#2196F3';
    else if (bookStatus === 'Pending') bookStatusColor = '#FF9800';

    const bookedAtTime = new Date(b.bookedAt || (b.date + ' ' + b.time));
    const hoursSinceBooking = (now - bookedAtTime) / (1000 * 60 * 60);
    const isCompleted = bookStatus === 'Completed';
    const isLocked = hoursSinceBooking > 24 || isCancelled || isCompleted;

    let lockMessage = "Booking modification period has expired.";
    if (isCancelled) lockMessage = "This booking has been cancelled.";
    if (isCompleted) lockMessage = "This booking is already completed.";

    return { payStatusText, payStatusColor, bookStatus, bookStatusColor, isLocked, lockMessage, isCancelled, payStatus, actualBalance, paidAmount, totalAmount };
  };

  return (
    <main className="dashboard-container" style={{ paddingTop: '100px', paddingBottom: '60px' }}>
      <div className="container">
        <div className="modal-header">
          <h1>My Bookings</h1>
          <p>Manage your confirmed appointments and beauty schedule.</p>
        </div>

        <div style={{ marginBottom: '20px', padding: '14px 18px', background: '#fff8e1', border: '1px solid rgba(193, 155, 69, 0.3)', borderRadius: '10px', color: 'var(--color-secondary)', fontSize: '0.9rem', lineHeight: 1.5 }}>
          <i className="fa-solid fa-circle-info" style={{ color: 'var(--color-gold)', marginRight: '8px' }}></i>
          <strong>Important:</strong> Your booking will be confirmed only after successful payment of at least 50% of the total booking amount. You can also pay the full amount in advance.
        </div>

        <div className="bookings-table-wrapper">
          {fetchLoading && bookings.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '5rem 2rem' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem', color: 'var(--color-primary)' }}>
                <i className="fa-solid fa-spinner fa-spin"></i>
              </div>
              <h3>Loading your bookings...</h3>
              <p style={{ color: 'var(--color-text-muted)' }}>Please wait while we fetch your appointments.</p>
            </div>
          ) : error && bookings.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '5rem 2rem' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
              <h3>Unable to load bookings</h3>
              <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>{error}</p>
              <button className="btn btn-primary" onClick={() => dispatch(fetchBookings())}>Retry</button>
            </div>
          ) : bookings.length === 0 ? (
            <div id="noBookings" style={{ textAlign: 'center', padding: '5rem 2rem' }}>
              <div style={{ fontSize: '4rem', marginBottom: '1.5rem', opacity: 0.5 }}>
                <i className="fa-solid fa-calendar-days" style={{ color: 'var(--color-primary-light)' }}></i>
              </div>
              <h3>No Bookings Found</h3>
              <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem' }}>You haven't booked any beauty services yet.</p>
              <Link to="/services" className="btn btn-primary">View Services</Link>
            </div>
          ) : (
            <div className="bookings-list">
              <div className="booking-row header">
                <div className="booking-cell">Service / Package</div>
                <div className="booking-cell">Date</div>
                <div className="booking-cell">Time</div>
                <div className="booking-cell">Total</div>
                <div className="booking-cell">Booking Status</div>
                <div className="booking-cell">Payment Status</div>
              </div>

              {bookings.map(b => {
                const { payStatusText, payStatusColor, bookStatus, bookStatusColor, isLocked, lockMessage, isCancelled, payStatus, actualBalance, paidAmount, totalAmount } = getStatusDisplay(b);
                const showReminder =
                  b.paymentReminder &&
                  b.paymentReminder.sent &&
                  !b.paymentReminder.resolved &&
                  actualBalance > 0 &&
                  !isCancelled &&
                  !b.isRemoved &&
                  bookStatus !== 'Completed';

                return (
                  <React.Fragment key={b.id}>
                  <div className={`booking-row ${isCancelled ? 'cancelled' : ''}`}>
                    <div className="booking-cell" data-label="Service">
                      <div className="service-names">{b.services.map(s => s.name).join(', ')}</div>
                    </div>
                    <div className="booking-cell" data-label="Date">{b.date}</div>
                    <div className="booking-cell" data-label="Time">{b.time}</div>
                    <div className="booking-cell" data-label="Total">
                      <div style={{ fontWeight: 600 }}>Total Amount: ₹{totalAmount.toLocaleString('en-IN')}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-primary)', marginTop: '4px' }}>
                        Amount Paid: ₹{paidAmount.toLocaleString('en-IN')}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: actualBalance > 0 ? '#dc2626' : '#2e7d32', marginTop: '2px', fontWeight: 600 }}>
                        Remaining Amount: ₹{actualBalance.toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div className="booking-cell" data-label="Booking Status">
                      <span style={{ color: bookStatusColor, fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase' }}>
                        {bookStatus}
                      </span>
                    </div>
                    <div className="booking-cell" data-label="Payment Status">
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '20px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <span style={{ color: payStatusColor, fontWeight: 600, fontSize: '0.8rem', padding: '4px 10px', background: `${payStatusColor}15`, borderRadius: '4px', border: `1px solid ${payStatusColor}30`, display: 'inline-block', whiteSpace: 'nowrap', width: 'fit-content' }}>
                            {payStatusText}
                          </span>
                          {!isCancelled && !b.isRemoved && bookStatus !== 'Completed' && payStatus === 'Pending' && (
                            <button onClick={() => handlePayRemaining(b.id)} style={{ background: 'var(--color-primary)', color: 'white', border: 'none', padding: '4px 10px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>
                              Pay Now
                            </button>
                          )}
                          {!isCancelled && !b.isRemoved && bookStatus !== 'Completed' && (payStatus === 'Partially Paid' || payStatus === 'Partial') && actualBalance > 0 && (
                            <button onClick={() => handlePayRemaining(b.id)} style={{ background: 'var(--color-primary)', color: 'white', border: 'none', padding: '4px 10px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>
                              Pay Remaining
                            </button>
                          )}
                        </div>
                        
                        <div className="booking-actions" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <button
                            type="button"
                            className="view-bill-btn"
                            title="View Bill / Invoice"
                            onClick={() => setInvoiceBookingId(b.id)}
                          >
                            <i className="fa-solid fa-file-invoice"></i> View Bill
                          </button>
                          {!isCancelled && (
                            <>
                              <button
                                className="edit-btn"
                                title={isLocked ? lockMessage : 'Edit Booking'}
                                onClick={() => isLocked ? window.showAppAlert && window.showAppAlert(lockMessage) : openEditModal(b.id)}
                                style={{ background: isLocked ? '#f5f5f5' : '#f0f0f0', border: 'none', cursor: isLocked ? 'not-allowed' : 'pointer', width: '32px', height: '32px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isLocked ? '#ccc' : 'var(--color-primary)', transition: 'all 0.2s' }}
                                disabled={isLocked}
                              >
                                <i className="fa-solid fa-pen-to-square"></i>
                              </button>
                              <button
                                className="delete-btn"
                                title={isLocked ? lockMessage : 'Cancel Booking'}
                                onClick={() => isLocked ? window.showAppAlert && window.showAppAlert(lockMessage) : handleCancelBooking(b.id)}
                                style={{ background: isLocked ? '#f5f5f5' : '#fee2e2', border: 'none', cursor: isLocked ? 'not-allowed' : 'pointer', width: '32px', height: '32px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isLocked ? '#ccc' : '#dc2626', transition: 'all 0.2s' }}
                                disabled={isLocked}
                              >
                                <i className="fa-solid fa-trash"></i>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  {showReminder && (
                    <div style={{ background: '#fff4e5', border: '1px solid rgba(211, 84, 0, 0.25)', borderRadius: '8px', padding: '10px 14px', margin: '6px 0 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap', fontSize: '0.85rem', color: '#8a3c00' }}>
                      <div>
                        <i className="fa-solid fa-bell" style={{ marginRight: '8px', color: '#d35400' }}></i>
                        <strong>Payment Reminder:</strong> Your booking has a remaining balance of ₹{actualBalance.toLocaleString('en-IN')}. Please complete your payment to avoid any booking issues.
                      </div>
                      <button
                        onClick={() => handlePayRemaining(b.id)}
                        style={{ background: '#d35400', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}
                      >
                        Pay Remaining
                      </button>
                    </div>
                  )}
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <div className="glow-alert-overlay active" style={{ display: 'flex' }}>
          <div className="glow-alert-card" style={{ maxWidth: '600px' }}>
            <h3 style={{ marginBottom: '20px' }}>✏️ Edit Booking</h3>
            <div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '5px' }}>Services</label>
                <div style={{ background: '#f9f9f9', padding: '10px', borderRadius: '8px', border: '1px solid #eee', marginBottom: '10px' }}>
                  {editServices.map((s, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px', fontSize: '0.9rem' }}>
                      <span>{s.name}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontWeight: 600 }}>₹{s.price.toLocaleString('en-IN')}</span>
                        <button onClick={() => setEditServices(editServices.filter((_, i) => i !== idx))} style={{ color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer', padding: '0 5px' }}><i className="fa-solid fa-trash"></i></button>
                      </div>
                    </div>
                  ))}
                  <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                    <select value={serviceToAdd} onChange={e => setServiceToAdd(e.target.value)} className="form-input" style={{ flex: 1, padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}>
                      <option value="">Select service to add...</option>
                      {allOptions.map((opt, i) => (
                        <option key={i} value={opt.name}>{opt.name} - ₹{opt.price.toLocaleString('en-IN')}</option>
                      ))}
                    </select>
                    <button onClick={() => {
                      if (!serviceToAdd) return;
                      const svc = allOptions.find(o => o.name === serviceToAdd);
                      if (svc) setEditServices([...editServices, svc]);
                      setServiceToAdd('');
                    }} style={{ background: 'var(--color-secondary)', color: 'white', border: 'none', padding: '0 15px', borderRadius: '4px', cursor: 'pointer' }}>Add</button>
                  </div>
                  {(servicesError || packagesError) && (
                    <div style={{ background: '#fee2e2', color: '#dc2626', padding: '8px 12px', borderRadius: '6px', marginTop: '8px', fontSize: '0.85rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                      <span>⚠️ Could not load all options ({servicesError || packagesError}).</span>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                        disabled={servicesLoading || packagesLoading}
                        onClick={() => {
                          if (servicesError) dispatch(fetchServices());
                          if (packagesError) dispatch(fetchPackages());
                        }}
                      >
                        {servicesLoading || packagesLoading ? 'Retrying...' : 'Retry'}
                      </button>
                    </div>
                  )}
                </div>
                {(() => {
                  const currentTotal = editServices.reduce((sum, s) => sum + s.price, 0);
                  const activeBooking = bookings.find(b => b.id === bookingToEdit) || {};
                  const amountPaid = activeBooking.amountPaid !== undefined ? activeBooking.amountPaid : (activeBooking.paymentStatus === 'Paid' ? activeBooking.total : (activeBooking.total / 2));
                  let newRemaining = currentTotal - amountPaid;
                  if (newRemaining < 0) newRemaining = 0;
                  return (
                    <div style={{ display: 'flex', justifyContent: 'space-between', background: '#e0f2fe', padding: '10px', borderRadius: '8px', fontSize: '0.9rem' }}>
                      <div>New Total: <strong>₹{currentTotal.toLocaleString('en-IN')}</strong></div>
                      <div>Paid: <strong>₹{(amountPaid || 0).toLocaleString('en-IN')}</strong></div>
                      <div style={{ color: newRemaining > 0 ? '#dc2626' : '#16a34a' }}>Remaining: <strong>₹{newRemaining.toLocaleString('en-IN')}</strong></div>
                    </div>
                  );
                })()}
              </div>

              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '5px' }}>New Date</label>
                <input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} min={new Date().toISOString().split('T')[0]} className="form-input" style={{ width: '100%', padding: '10px', border: '2px solid #e0e0e0', borderRadius: '8px' }} />
              </div>
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '5px' }}>New Time</label>
                <select value={editTime} onChange={(e) => setEditTime(e.target.value)} className="form-input" style={{ width: '100%', padding: '10px', border: '2px solid #e0e0e0', borderRadius: '8px' }}>
                  <option value="09:00 AM">09:00 AM</option>
                  <option value="09:30 AM">09:30 AM</option>
                  <option value="10:00 AM">10:00 AM</option>
                  <option value="10:30 AM">10:30 AM</option>
                  <option value="11:00 AM">11:00 AM</option>
                  <option value="11:30 AM">11:30 AM</option>
                  <option value="12:00 PM">12:00 PM</option>
                  <option value="12:30 PM">12:30 PM</option>
                  <option value="01:00 PM">01:00 PM</option>
                  <option value="01:30 PM">01:30 PM</option>
                  <option value="02:00 PM">02:00 PM</option>
                  <option value="02:30 PM">02:30 PM</option>
                  <option value="03:00 PM">03:00 PM</option>
                  <option value="03:30 PM">03:30 PM</option>
                  <option value="04:00 PM">04:00 PM</option>
                  <option value="04:30 PM">04:30 PM</option>
                  <option value="05:00 PM">05:00 PM</option>
                  <option value="05:30 PM">05:30 PM</option>
                </select>
              </div>
              <div style={{ background: '#fff3cd', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '0.85rem', color: '#856404' }}>
                <strong>⚠️ Refund Policy:</strong> Changes allowed only within 24 hours of booking confirmation. After that, no refund will be provided.
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleConfirmEdit} disabled={updateLoading}>
                {updateLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Booking Invoice / Bill Modal */}
      {(() => {
        const invoiceBooking = invoiceBookingId
          ? bookings.find((b) => String(b.id) === String(invoiceBookingId))
          : null;
        if (!invoiceBooking) return null;

        const { bookStatus, actualBalance, paidAmount, totalAmount } = getStatusDisplay(invoiceBooking);
        const autoPaymentStatus = getAutomaticPaymentStatus(invoiceBooking);
        const createdTimestamp = invoiceBooking.createdAt || invoiceBooking.bookedAt;
        const formattedCreatedAt = createdTimestamp
          ? new Date(createdTimestamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
          : 'Not Available';

        const customerName =
          invoiceBooking.name ||
          (user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '') ||
          'Valued Customer';
        const customerEmail = invoiceBooking.email || (user && user.email) || 'Not Available';
        const customerPhone = invoiceBooking.phone || (user && user.phone) || 'Not Available';

        const handleDownloadPdf = () => {
          if (window.showAppToast) {
            window.showAppToast('Choose "Save as PDF" in the print dialog to download your invoice.', 'info');
          }
          setTimeout(() => {
            window.print();
          }, 150);
        };

        return (
          <div className="invoice-modal-overlay" onClick={() => setInvoiceBookingId(null)}>
            <div
              id="glownest-invoice-print"
              className="invoice-modal-card"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="invoice-header">
                <div className="invoice-brand">
                  <img src={logoImg} alt="GlowNest Logo" />
                  <div>
                    <h2 style={{ margin: 0, fontSize: '1.35rem', color: 'var(--color-secondary)' }}>GlowNest</h2>
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Beauty &amp; Wellness Studio</span>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--color-primary)', letterSpacing: '0.5px' }}>
                    BOOKING INVOICE
                  </div>
                  <div style={{ fontFamily: 'monospace', fontSize: '0.88rem', fontWeight: 600, marginTop: '4px' }}>
                    Booking ID: {invoiceBooking.id}
                  </div>
                </div>
              </div>

              <div className="invoice-meta-grid">
                <div>
                  <div style={{ fontWeight: 700, marginBottom: '6px', color: 'var(--color-primary)' }}>Customer Details</div>
                  <div><strong>Name:</strong> {customerName}</div>
                  <div><strong>Email:</strong> {customerEmail}</div>
                  <div><strong>Phone:</strong> {customerPhone}</div>
                </div>
                <div>
                  <div style={{ fontWeight: 700, marginBottom: '6px', color: 'var(--color-primary)' }}>Booking Details</div>
                  <div><strong>Created At:</strong> {formattedCreatedAt}</div>
                  <div><strong>Appointment:</strong> {invoiceBooking.date} at {invoiceBooking.time}</div>
                  <div><strong>Booking Status:</strong> {bookStatus}</div>
                  <div><strong>Payment Status:</strong> {autoPaymentStatus}</div>
                </div>
              </div>

              <table className="invoice-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Service / Package</th>
                    <th style={{ textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {invoiceBooking.services && invoiceBooking.services.length > 0 ? (
                    invoiceBooking.services.map((svc, idx) => (
                      <tr key={idx}>
                        <td>{idx + 1}</td>
                        <td>{svc.name}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>
                          ₹{Number(svc.price || 0).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="3" style={{ textAlign: 'center', color: 'var(--color-text-muted)' }}>
                        No service details available
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              <div className="invoice-summary-box">
                <div className="invoice-summary-row">
                  <span>Total Booking Amount</span>
                  <strong>₹{totalAmount.toLocaleString('en-IN')}</strong>
                </div>
                <div className="invoice-summary-row" style={{ color: '#2e7d32' }}>
                  <span>Amount Paid</span>
                  <strong>₹{paidAmount.toLocaleString('en-IN')}</strong>
                </div>
                <div className="invoice-summary-row" style={{ color: actualBalance > 0 ? '#c0392b' : '#2e7d32', borderTop: '1px dashed rgba(109,76,65,0.2)', paddingTop: '8px' }}>
                  <span>Remaining Amount</span>
                  <strong>₹{actualBalance.toLocaleString('en-IN')}</strong>
                </div>
              </div>

              <div style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--color-text-muted)', marginBottom: '16px' }}>
                Thank you for choosing GlowNest!
              </div>

              <div className="invoice-actions invoice-no-print">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setInvoiceBookingId(null)}
                >
                  Close
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => window.print()}
                >
                  <i className="fa-solid fa-print" style={{ marginRight: '6px' }}></i>
                  Print Invoice
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleDownloadPdf}
                >
                  <i className="fa-solid fa-file-arrow-down" style={{ marginRight: '6px' }}></i>
                  Download PDF
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </main>
  );
}
