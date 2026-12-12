import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AddOrder from './AddOrder';
import axiosInstance from '../../api/axiosInstance';

jest.mock('../../api/axiosInstance', () => ({
  __esModule: true,
  default: { get: jest.fn(), put: jest.fn(), post: jest.fn(), delete: jest.fn() },
}));
// CRA's Jest can't resolve react-router-dom v7 (package "exports"), and the cart only needs useNavigate
jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn() }), { virtual: true });
jest.mock('react-hot-toast', () => {
  const toast = jest.fn();
  toast.success = jest.fn();
  toast.error = jest.fn();
  return { __esModule: true, default: toast };
});

const CART = [
  { oid: 11, fid: 'F101', fname: 'Margherita Pizza', fprice: 420, qty: 1 },
  { oid: 12, fid: 'F105', fname: 'Chicken Biryani', fprice: 350, qty: 2 },
];

function renderCart(width) {
  window.innerWidth = width;
  return render(<AddOrder />);
}

beforeEach(() => {
  localStorage.setItem('user', 'tester');
  axiosInstance.get.mockResolvedValue({ data: CART });
  axiosInstance.delete.mockResolvedValue({});
  axiosInstance.put.mockResolvedValue({});
});

afterEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

describe.each([['desktop', 1280], ['mobile', 500]])('cart on %s', (_name, width) => {
  test('shows a Remove button per item and deletes the right one', async () => {
    renderCart(width);
    const removeButtons = await screen.findAllByRole('button', { name: /remove .* from cart/i });
    expect(removeButtons).toHaveLength(2);

    fireEvent.click(screen.getByRole('button', { name: 'Remove Chicken Biryani from cart' }));

    await waitFor(() => expect(axiosInstance.delete).toHaveBeenCalledWith('/orders/delete/12'));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Remove Chicken Biryani from cart' })).toBeNull());
    expect(screen.getByRole('button', { name: 'Remove Margherita Pizza from cart' })).toBeInTheDocument();
  });

  test('keeps the item when the server refuses to delete it', async () => {
    axiosInstance.delete.mockRejectedValue(new Error('403'));
    renderCart(width);

    fireEvent.click(await screen.findByRole('button', { name: 'Remove Margherita Pizza from cart' }));

    await waitFor(() => expect(axiosInstance.delete).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('button', { name: 'Remove Margherita Pizza from cart' })).toBeInTheDocument();
  });

  test('removing the last item shows the empty cart, not fake sample dishes', async () => {
    axiosInstance.get.mockResolvedValue({ data: [CART[0]] });
    renderCart(width);

    fireEvent.click(await screen.findByRole('button', { name: 'Remove Margherita Pizza from cart' }));

    expect(await screen.findByText(/Tray is Empty/i)).toBeInTheDocument();
    expect(screen.queryByText(/Artisanal Pepperoni Pizza/i)).toBeNull();
  });
});

test('an empty cart from the server shows the empty state, not demo items', async () => {
  axiosInstance.get.mockResolvedValue({ data: [] });
  renderCart(1280);
  expect(await screen.findByText(/Tray is Empty/i)).toBeInTheDocument();
  expect(screen.queryByText(/Smoky BBQ Burger/i)).toBeNull();
});
