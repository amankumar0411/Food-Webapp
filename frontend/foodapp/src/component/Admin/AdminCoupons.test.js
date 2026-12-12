import '@testing-library/jest-dom';
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AdminCoupons from './AdminCoupons';
import axiosInstance from '../../api/axiosInstance';

const mockNavigate = jest.fn();

jest.mock('../../api/axiosInstance', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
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
  localStorage.setItem('role', 'admin');
  window.innerWidth = 1280;
});

afterEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

test('AdminCoupons renders voucher KPIs, filters coupons, and creates a new voucher', async () => {
  axiosInstance.get.mockResolvedValue({
    data: [
      {
        id: 1,
        code: 'ZAYKA20',
        discountType: 'PERCENTAGE',
        discountValue: 20,
        minOrderAmount: 299,
        maxDiscountAmount: 120,
        timesUsed: 4,
        usageLimit: 50,
        active: true,
      },
      {
        id: 2,
        code: 'EXPIRED50',
        discountType: 'FIXED',
        discountValue: 50,
        minOrderAmount: 400,
        timesUsed: 10,
        active: false,
      },
    ],
  });

  axiosInstance.post.mockResolvedValue({ data: { id: 3, code: 'FESTIVE15' } });

  render(<AdminCoupons />);

  await waitFor(() => expect(screen.getByText('ZAYKA20')).toBeInTheDocument());
  expect(screen.getByText('Discount Code Management')).toBeInTheDocument();
  expect(screen.getByText('EXPIRED50')).toBeInTheDocument();

  // Filter Active tab hides inactive coupon
  fireEvent.click(screen.getByRole('button', { name: /Active \(1\)/i }));
  expect(screen.getByText('ZAYKA20')).toBeInTheDocument();
  expect(screen.queryByText('EXPIRED50')).not.toBeInTheDocument();

  // Open Create Voucher modal and submit new coupon
  fireEvent.click(screen.getByRole('button', { name: /Create Voucher/i }));
  fireEvent.change(screen.getByPlaceholderText('e.g. ZAYKA50'), { target: { value: 'FESTIVE15' } });
  fireEvent.change(screen.getByPlaceholderText('e.g. 20'), { target: { value: '15' } });
  fireEvent.click(screen.getByRole('button', { name: /Create Coupon/i }));

  await waitFor(() =>
    expect(axiosInstance.post).toHaveBeenCalledWith(
      '/coupons/admin',
      expect.objectContaining({
        code: 'FESTIVE15',
        discountType: 'PERCENTAGE',
        discountValue: 15,
        active: true,
      })
    )
  );
});
