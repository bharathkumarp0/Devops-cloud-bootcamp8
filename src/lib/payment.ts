import { OPEN_PAYMENT } from './registration'

export const PAYMENT = { amountInr: 999, currency: 'INR' }

/** Opens the UPI payment screen (components/PaymentModal.tsx). Every "Pay & Book Your Seat" button calls this. */
export function startPayment() {
  window.dispatchEvent(new Event(OPEN_PAYMENT))
}
