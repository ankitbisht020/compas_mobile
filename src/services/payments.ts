/**
 * Runs the payment gateway's checkout for an order and pays it.
 *
 * Today the API uses a mock gateway, so this confirms straight away. For Razorpay, open
 * Razorpay Checkout with `order.orderId` here and pass what it returns as the payload.
 */
import type { Booking, PaymentOrder } from '@/data/types';
import { ApiError, confirmPayment } from '@/services/api';

export async function payOrder(order: PaymentOrder): Promise<Booking> {
  if (order.provider !== 'mock') {
    throw new ApiError(0, 'gateway_unsupported', 'This payment method is not available in the app yet.');
  }
  return confirmPayment(order.id, { method: 'UPI' });
}
