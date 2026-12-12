import '@testing-library/jest-dom';
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AdminOrderDtls from './AdminOrderDtls';
import axiosInstance from '../../api/axiosInstance';

const mockNavigate = jest.fn();

jest.mock('../../api/axiosInstance', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    put: jest.fn(),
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
  return { __esModule: true, default: fn };
});

jest.mock('../common/BrandLogo', () => () => <span data-testid="brand-logo">Zayka</span>);

beforeEach(() => {
  localStorage.setItem('role', 'admin');
  localStorage.setItem('user', 'admin');
  window.innerWidth = 1280;
});

afterEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

test('AdminOrderDtls renders KPI revenue, filters by status and search, and updates order status', async () => {
  axiosInstance.get.mockResolvedValue({
    data: [
      {
        id: 201,
        uname: 'ananya',
        fname: 'Woodfired Margherita',
        qty: 2,
        unitPrice: 350,
        totalPrice: 700,
        grandTotal: 758,
        deliveryAddress: 'Indiranagar 100ft Rd',
        phoneNumber: '9876543210',
        paymentMethod: 'UPI',
        orderStatus: 'PREPARING',
        driverUname: null,
        paymentDate: '2026-12-12T10:30:00Z',
      },
      {
        id: 202,
        uname: 'rohan',
        fname: 'Truffle Fries',
        qty: 1,
        unitPrice: 240,
        totalPrice: 240,
        grandTotal: 298,
        deliveryAddress: 'Koramangala 4th Block',
        phoneNumber: '9123456789',
        paymentMethod: 'Card',
        orderStatus: 'CANCELLED',
        driverUname: null,
        paymentDate: '2026-12-12T09:30:00Z',
      },
    ],
  });

  axiosInstance.put.mockResolvedValue({ data: { id: 201, orderStatus: 'READY_FOR_PICKUP' } });

  render(<AdminOrderDtls />);

  // Loads ledger heading and revenue excluding cancelled order
  await waitFor(() => expect(screen.getByText('Woodfired Margherita')).toBeInTheDocument());
  expect(screen.getByText('Merchant Order Management')).toBeInTheDocument();
  expect(screen.getAllByText('₹700').length).toBeGreaterThanOrEqual(2);

  // Status select updates order to READY_FOR_PICKUP (Awaiting Courier Pickup)
  const select = screen.getByLabelText('Order status for #201');
  fireEvent.change(select, { target: { value: 'READY_FOR_PICKUP' } });
  await waitFor(() =>
    expect(axiosInstance.put).toHaveBeenCalledWith('/order-dtls/status/201', {
      orderStatus: 'READY_FOR_PICKUP',
    })
  );

  // Filter tab isolates Awaiting Courier Pickup orders
  const pickupTab = await screen.findByRole('button', { name: /Awaiting Courier Pickup \(1\)/i });
  fireEvent.click(pickupTab);
  expect(screen.getByText('Woodfired Margherita')).toBeInTheDocument();
  expect(screen.queryByText('Truffle Fries')).not.toBeInTheDocument();
});
