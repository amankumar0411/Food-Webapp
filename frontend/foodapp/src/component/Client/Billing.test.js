import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Billing from './Billing';
import axiosInstance from '../../api/axiosInstance';
import toast from 'react-hot-toast';

const mockNavigate = jest.fn();

jest.mock('../../api/axiosInstance', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), delete: jest.fn() },
}));
jest.mock('react-router-dom', () => ({ useNavigate: () => mockNavigate }), { virtual: true });
jest.mock('react-hot-toast', () => {
  const fn = jest.fn();
  fn.success = jest.fn();
  fn.error = jest.fn();
  fn.loading = jest.fn(() => 'toast-id');
  fn.dismiss = jest.fn();
  return { __esModule: true, default: fn };
});

const CART_ITEMS = [
  { oid: 1, fid: 'F101', fname: 'Margherita Pizza', fprice: 400, qty: 2 },
];

beforeEach(() => {
  localStorage.setItem('user', 'tester');
  window.innerWidth = 1280;
  axiosInstance.get.mockImplementation((url) => {
    if (url.startsWith('/orders/user/details/')) {
      return Promise.resolve({ data: CART_ITEMS });
    }
    if (url.startsWith('/api/addresses/')) {
      return Promise.resolve({
        data: [{ id: 1, label: 'Home', fullAddress: '42 Garden St', isDefault: true }],
      });
    }
    return Promise.resolve({ data: [] });
  });
});

afterEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

test('loads /api/addresses, computes subtotal with item qty, and applies coupon code from res.data.code', async () => {
  axiosInstance.post.mockResolvedValue({
    data: { valid: true, code: 'WELCOME50', discountAmount: 150, message: 'Applied' },
  });

  render(<Billing />);

  await screen.findByText('Margherita Pizza');
  expect(axiosInstance.get).toHaveBeenCalledWith('/api/addresses/tester');
  // 2 * 400 = 800 subtotal (line price + subtotal), + 58 tax = 858
  expect(screen.getAllByText('₹800').length).toBeGreaterThanOrEqual(2);
  expect(screen.getAllByText('₹858').length).toBeGreaterThan(0);

  fireEvent.change(screen.getByPlaceholderText(/Enter voucher code/i), { target: { value: 'welcome50' } });
  fireEvent.click(screen.getByRole('button', { name: /Apply/i }));

  await waitFor(() => expect(screen.getByText('WELCOME50')).toBeInTheDocument());
  expect(screen.getByText(/-₹150/)).toBeInTheDocument();
});

test('shows server error and stays on billing when order save fails', async () => {
  axiosInstance.post.mockRejectedValue({
    response: { data: { error: 'Margherita Pizza is out of stock' } },
  });

  render(<Billing />);
  await screen.findByText('Margherita Pizza');

  fireEvent.click(screen.getByRole('button', { name: /Authorize & Place Order/i }));

  await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Margherita Pizza is out of stock'));
  expect(mockNavigate).not.toHaveBeenCalledWith('/order-confirmation', expect.anything());
});
