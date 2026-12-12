import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminSiteContent from './AdminSiteContent';
import axiosInstance from '../../api/axiosInstance';
import toast from 'react-hot-toast';

const mockNavigate = jest.fn();

jest.mock('../../api/axiosInstance', () => ({
  __esModule: true,
  default: { get: jest.fn(), put: jest.fn(), post: jest.fn(), delete: jest.fn() },
}));

jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}), { virtual: true });

jest.mock('react-hot-toast', () => {
  const fn = jest.fn();
  fn.success = jest.fn();
  fn.error = jest.fn();
  return { __esModule: true, default: fn };
});

test('AdminSiteContent loads hero banner/categories and submits PUT /api/site-content', async () => {
  axiosInstance.get.mockImplementation((url) => {
    if (url === '/api/site-content') {
      return Promise.resolve({
        data: {
          heroBadge: 'Weekend Specials',
          heroTitleLine1: 'Fresh From Hearth',
          heroTitleLine2: 'Crafted For You',
          heroSubtitle: 'Delivered warm.',
          heroImageUrl: 'https://example.com/hero.jpg',
          heroImageAlt: 'Hero Dish',
          categories: [{ slug: 'pizzas', label: 'Pizzas', img: 'https://example.com/p.jpg' }],
        },
      });
    }
    return Promise.resolve({ data: [] });
  });
  axiosInstance.put.mockResolvedValue({ data: { heroBadge: 'Updated Badge' } });

  render(<AdminSiteContent />);

  const badgeInput = await screen.findByDisplayValue('Weekend Specials');
  fireEvent.change(badgeInput, { target: { value: 'Updated Badge' } });
  fireEvent.click(screen.getByRole('button', { name: /Save Banner & Site Content/i }));

  await waitFor(() => expect(axiosInstance.put).toHaveBeenCalledWith(
    '/api/site-content',
    expect.objectContaining({ heroBadge: 'Updated Badge' })
  ));
  expect(toast.success).toHaveBeenCalled();
});
