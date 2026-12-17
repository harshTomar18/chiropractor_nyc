import { createContext, useCallback, useContext, useState } from 'react';
import BookingModal from '../components/booking/BookingModal';

const BookingContext = createContext(null);

export function BookingProvider({ children }) {
  const [modalState, setModalState] = useState({
    isOpen: false,
    doctor: '',
    location: '',
    specialty: '',
  });

  const openBooking = useCallback((options = {}) => {
    setModalState({
      isOpen: true,
      doctor: options.doctor || '',
      location: options.location || '',
      specialty: options.specialty || '',
    });
  }, []);

  const closeBooking = useCallback(() => {
    setModalState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  return (
    <BookingContext.Provider value={{ openBooking, closeBooking }}>
      {children}
      {modalState.isOpen && (
        <BookingModal
          initialDoctor={modalState.doctor}
          initialLocation={modalState.location}
          initialSpecialty={modalState.specialty}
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
