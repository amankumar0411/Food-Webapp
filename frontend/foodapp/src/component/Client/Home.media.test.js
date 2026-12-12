import '@testing-library/jest-dom';
import React from 'react';
import { render, screen } from '@testing-library/react';
import Home from './Home';
import axiosInstance from '../../api/axiosInstance';
import { HERO_BANNER, CUISINE_CATEGORIES } from './homeMedia';

const mockNavigate = jest.fn();

jest.mock('../../api/axiosInstance', () => ({
  __esModule: true,
  default: { get: jest.fn(() => Promise.resolve({ data: [] })), post: jest.fn() },
}));

jest.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => ({ pathname: '/', search: '', key: 'home' }),
}), { virtual: true });

jest.mock('react-hot-toast', () => {
  const fn = jest.fn();
  fn.success = jest.fn();
  fn.error = jest.fn();
  fn.loading = jest.fn(() => 'id');
  fn.dismiss = jest.fn();
  return { __esModule: true, default: fn };
});

afterEach(() => {
  jest.clearAllMocks();
});

test.each([
  ['desktop', 1280],
  ['mobile', 375],
])('%s Home renders the shared hero banner and all cuisine category images', async (_mode, width) => {
  window.innerWidth = width;
  axiosInstance.get.mockResolvedValue({ data: [] });

  render(<Home />);

  const heroImg = await screen.findByAltText(HERO_BANNER.imageAlt);
  expect(heroImg).toHaveAttribute('src', HERO_BANNER.imageUrl);

  for (const cat of CUISINE_CATEGORIES) {
    const img = screen.getByAltText(cat.label);
    expect(img).toHaveAttribute('src', cat.img);
  }
});
