import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import OrderTracking from './OrderTracking';
import axiosInstance from '../../../api/axiosInstance';

const mockNavigate = jest.fn();

jest.mock('../../../api/axiosInstance', () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() },
}));

jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => ({ state: null }),
}), { virtual: true });

jest.mock('react-hot-toast', () => {
  const fn = jest.fn();
  fn.success = jest.fn();
  fn.error = jest.fn();
  return { __esModule: true, default: fn };
});

beforeEach(() => {
  localStorage.setItem('user', 'tester');
  window.innerWidth = 1280;
});

afterEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

test('OrderTracking renders live backend order status and assigned courier', async () => {
  axiosInstance.get.mockResolvedValue({
    data: [
      {
        id: 712,
        fid: 'F101',
        fname: 'Woodfired Margherita',
        qty: 2,
        totalPrice: 840,
        grandTotal: 898,
        deliveryAddress: '100ft Rd Indiranagar',
        orderStatus: 'OUT_FOR_DELIVERY',
        driverUname: 'rider_arjun',
        paymentMethod: 'UPI',
        paymentDate: '2026-12-12T10:00:00Z',
      },
    ],
  });

  render(<OrderTracking />);

  await waitFor(() => expect(screen.getByText(/Order #ZYK-712/i)).toBeInTheDocument());
  expect(screen.getByText(/Courier: rider_arjun/i)).toBeInTheDocument();
  expect(screen.getAllByText(/Out for Delivery/i).length).toBeGreaterThan(0);
  expect(screen.queryByText(/Ramesh Kumar/i)).not.toBeInTheDocument();
});
