import { createContext, useCallback, useContext, useState } from 'react';
import BookingModal from '../components/booking/BookingModal';
import { trackDoctorCallClick } from '../services/api';

const BookingContext = createContext(null);

export function BookingProvider({ children }) {
  const [modalState, setModalState] = useState({
    isOpen: false,
    doctor: '',
    doctorName: '',
    location: '',
    specialty: '',
    callMode: false,
    contactPhone: '',
    callClickId: '',
  });

  const openBooking = useCallback((options = {}) => {
    setModalState({
      isOpen: true,
      doctor: options.doctor || '',
      doctorName: options.doctorName || '',
      location: options.location || '',
      specialty: options.specialty || '',
      callMode: Boolean(options.callMode),
      contactPhone: options.contactPhone || '',
      callClickId: options.callClickId || '',
    });
  }, []);

  const openCallBooking = useCallback((doc) => {
    if (!doc) return;
    setModalState({
      isOpen: true,
      doctor: doc.id || '',
      doctorName: doc.name || '',
      location: doc.locationSlug || '',
      specialty: doc.specialtySlug || '',
      callMode: true,
      contactPhone: doc.contactPhone || '',
      callClickId: '',
    });

    trackDoctorCallClick({
      doctorId: doc.id || '',
      doctorName: doc.name || '',
      contactPhone: doc.contactPhone || '',
    })
      .then((res) => {
        if (res?.clickId) {
          setModalState((prev) => (prev.isOpen ? { ...prev, callClickId: res.clickId } : prev));
        }
      })
      .catch(() => {});
  }, []);

  const closeBooking = useCallback(() => {
    setModalState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  return (
    <BookingContext.Provider value={{ openBooking, openCallBooking, closeBooking }}>
      {children}
      {modalState.isOpen && (
        <BookingModal
          initialDoctor={modalState.doctor}
          initialDoctorName={modalState.doctorName}
          initialLocation={modalState.location}
          initialSpecialty={modalState.specialty}
          callMode={modalState.callMode}
          initialContactPhone={modalState.contactPhone}
          callClickId={modalState.callClickId}
          onClose={closeBooking}
        />
      )}
    </BookingContext.Provider>
  );
}

export function useBookingModal() {
  const ctx = useContext(BookingContext);
  if (!ctx) {
    throw new Error('useBookingModal must be used inside BookingProvider');
  }
  return ctx;
}
