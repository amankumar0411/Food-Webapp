import '@testing-library/jest-dom';
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import DriverDashboard from './DriverDashboard';
import axiosInstance from '../../api/axiosInstance';

const mockNavigate = jest.fn();

jest.mock('../../api/axiosInstance', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    put: jest.fn(),
    post: jest.fn(),
  },
}));

jest.mock(
  'react-router-dom',
  () => ({
    useNavigate: () => mockNavigate,
  }),
  { virtual: true }
);

jest.mock('react-hot-toast', () => {
  const fn = jest.fn();
  fn.success = jest.fn();
  fn.error = jest.fn();
  fn.loading = jest.fn(() => 'toast-id');
  fn.dismiss = jest.fn();
  return { __esModule: true, default: fn };
});

jest.mock('../common/BrandLogo', () => () => <span data-testid="brand-logo">Zayka</span>);

beforeEach(() => {
  localStorage.setItem('user', 'rider_arjun');
  window.innerWidth = 1280;
});

afterEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

test('DriverDashboard displays KPI stats, separates unassigned and active trips, and handles pickup and handover', async () => {
  axiosInstance.get.mockImplementation((url) => {
    if (url === '/order-dtls/driver/available') {
      return Promise.resolve({
        data: [
          {
            id: 101,
            fname: 'Paneer Tikka Bowl',
            qty: 2,
            deliveryAddress: '221B Residency Road',
            phoneNumber: '9876543210',
            uname: 'ananya',
            orderStatus: 'READY_FOR_PICKUP',
            driverUname: null,
          },
          {
            id: 102,
            fname: 'Garlic Naan Platter',
            qty: 1,
            deliveryAddress: '45 Koramangala 4th Block',
            phoneNumber: '9123456789',
            uname: 'rohan',
            orderStatus: 'OUT_FOR_DELIVERY',
            driverUname: 'rider_arjun',
          },
        ],
      });
    }
    if (url.startsWith('/order-dtls/driver/earnings/')) {
      return Promise.resolve({
        data: {
          completedTrips: 4,
          totalEarnings: 180,
          trips: [
            {
              id: 99,
              fname: 'Truffle Dal Makhani',
              qty: 1,
              deliveryAddress: '12 Indiranagar',
              uname: 'meera',
              paymentDate: '2026-12-12T12:00:00Z',
            },
          ],
        },
      });
    }
    return Promise.resolve({ data: [] });
  });

  axiosInstance.put.mockResolvedValue({ data: { message: 'ok' } });

  render(<DriverDashboard />);

  // Greeting and KPI stats load from earnings & available queue
  await waitFor(() => expect(screen.getByText(/Welcome back, rider_arjun/i)).toBeInTheDocument());
  await waitFor(() => expect(screen.getByText('₹180')).toBeInTheDocument());
  expect(screen.getByText('Completed Trips')).toBeInTheDocument();
  expect(screen.getByText('4')).toBeInTheDocument();
  expect(screen.getByText('Wallet Earnings')).toBeInTheDocument();
  expect(screen.getByText('Active Queue')).toBeInTheDocument();

  // Default tab shows only unassigned orders (#ORD-101) with Awaiting Courier Pickup status
  await waitFor(() => expect(screen.getByText(/#ORD-101/i)).toBeInTheDocument());
  expect(screen.getByText('Awaiting Courier Pickup')).toBeInTheDocument();
  expect(screen.getByText('1 awaiting courier pickup')).toBeInTheDocument();
  expect(screen.getByText(/Paneer Tikka Bowl/i)).toBeInTheDocument();
  expect(screen.queryByText(/#ORD-102/i)).not.toBeInTheDocument();

  // Accept unassigned pickup task -> calls PUT /order-dtls/driver/accept/101 and switches to active tab
  fireEvent.click(screen.getByRole('button', { name: /Accept Pickup Task/i }));
  await waitFor(() =>
    expect(axiosInstance.put).toHaveBeenCalledWith('/order-dtls/driver/accept/101', {
      driverUname: 'rider_arjun',
    })
  );

  // Active Trips tab shows assigned order (#ORD-102) and handover button
  await waitFor(() => expect(screen.getByText(/#ORD-102/i)).toBeInTheDocument());
  expect(screen.getByText(/Garlic Naan Platter/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /Confirm Delivery Handover/i }));
  await waitFor(() =>
    expect(axiosInstance.put).toHaveBeenCalledWith('/order-dtls/driver/deliver/102')
  );

  // Trip History tab renders completed trip
  fireEvent.click(screen.getByRole('button', { name: /Trip History/i }));
  expect(screen.getByText(/Truffle Dal Makhani/i)).toBeInTheDocument();
});
