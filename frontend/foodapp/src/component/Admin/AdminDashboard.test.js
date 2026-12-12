import '@testing-library/jest-dom';
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AdminDashboard from './AdminDashboard';
import axiosInstance from '../../api/axiosInstance';

const mockNavigate = jest.fn();

jest.mock('../../api/axiosInstance', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    put: jest.fn(),
    post: jest.fn(),
    delete: jest.fn(),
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
  localStorage.setItem('user', 'root_admin');
  localStorage.setItem('role', 'admin');
  window.innerWidth = 1280;
});

afterEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

test('AdminDashboard displays platform KPIs, navigates modules, and manages roles and merchant approval', async () => {
  axiosInstance.get.mockImplementation((url) => {
    if (url === '/order-dtls/all') {
      return Promise.resolve({
        data: [
          { id: 1, totalPrice: 450, orderStatus: 'READY_FOR_PICKUP', driverUname: null },
          { id: 2, totalPrice: 300, orderStatus: 'DELIVERED', driverUname: 'rider1' },
        ],
      });
    }
    if (url === '/api/restaurants') {
      return Promise.resolve({ data: [{ id: 'toscano', name: 'Toscano' }] });
    }
    if (url === '/food/fetch') {
      return Promise.resolve({ data: [{ fid: 'F1' }, { fid: 'F2' }] });
    }
    if (url === '/coupons/admin') {
      return Promise.resolve({ data: [{ id: 1, code: 'ZAYKA20', active: true }] });
    }
    if (url === '/register/admin/users') {
      return Promise.resolve({
        data: [
          {
            uname: 'root_admin',
            nm: 'Root Admin',
            email: 'admin@zayka.in',
            phno: '9999999999',
            role: 'admin',
          },
          {
            uname: 'chef1',
            nm: 'Chef Marco',
            email: 'marco@toscano.in',
            phno: '9888888888',
            role: 'merchant',
            restaurantName: 'Toscano',
            fssaiNumber: '12345678901234',
            merchantStatus: 'SUBMITTED',
          },
          {
            uname: 'rider1',
            nm: 'Arjun',
            email: 'arjun@fleet.in',
            phno: '9777777777',
            role: 'driver',
          },
        ],
      });
    }
    return Promise.resolve({ data: [] });
  });

  axiosInstance.put.mockResolvedValue({ data: { ok: true } });

  render(<AdminDashboard />);

  // Loads greeting, revenue, and directory rows
  await waitFor(() => expect(screen.getByText(/Welcome back, root_admin/i)).toBeInTheDocument());
  await waitFor(() => expect(screen.getByText('Chef Marco')).toBeInTheDocument());
  expect(screen.getByText('₹750')).toBeInTheDocument();
  expect(screen.getByText('1 awaiting pickup')).toBeInTheDocument();

  // Approve merchant application
  fireEvent.change(screen.getByLabelText('Merchant status for chef1'), {
    target: { value: 'APPROVED' },
  });
  await waitFor(() =>
    expect(axiosInstance.put).toHaveBeenCalledWith('/register/admin/merchants/chef1/status', {
      merchantStatus: 'APPROVED',
    })
  );

  // Filter Drivers tab isolates courier account
  fireEvent.click(screen.getByRole('button', { name: /Drivers \(1\)/i }));
  expect(screen.getByText('Arjun')).toBeInTheDocument();
  expect(screen.queryByText('Chef Marco')).not.toBeInTheDocument();

  // Clicking module CTA navigates to site-content editor
  fireEvent.click(screen.getByRole('button', { name: /Open Site Editor/i }));
  expect(mockNavigate).toHaveBeenCalledWith('/admin/site-content');
});
