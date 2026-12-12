import toast from 'react-hot-toast';

/** True only when both a username and a still-valid (unexpired) JWT are stored. */
export function isLoggedIn() {
  try {
    const user = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (!user || !token) return false;
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return Date.now() / 1000 < payload.exp;
  } catch {
    return false;
  }
}

/**
 * Call before any action that needs an account (adding to cart, voice ordering...).
 * Returns true if the user may continue. Otherwise it tells them to sign in (or create an
 * account) and sends them to /login, remembering where they were so login can bring them back.
 */
export function requireLogin(navigate, location, message = 'Please sign in to add items to your cart') {
  if (isLoggedIn()) return true;
  toast.error(`${message}. New here? You can create an account on the next screen.`, { id: 'login-required', duration: 4500 });
  const from = location ? `${location.pathname}${location.search || ''}` : '/';
  navigate('/login', { state: { from } });
  return false;
}
