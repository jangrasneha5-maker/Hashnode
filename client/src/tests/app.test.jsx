import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import api, { TOKEN_STORAGE_KEY } from '../api/axios';
import { AuthProvider } from '../context/AuthContext';
import ProtectedRoute from '../components/layout/ProtectedRoute';
import MarkdownPreview from '../components/editor/MarkdownPreview';
import Register from '../pages/Register';
import Login from '../pages/Login';
import Feed from '../pages/Feed';
import Dashboard from '../pages/Dashboard';
import Navbar from '../components/layout/Navbar';

vi.mock('../api/axios', () => ({
  TOKEN_STORAGE_KEY: 'hashnode_token',
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

const renderWithProviders = (ui, initialEntries = ['/']) =>
  render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>{ui}</AuthProvider>
    </MemoryRouter>
  );

describe('Hashnode Frontend Component & Security Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  describe('MarkdownPreview & XSS Safety', () => {
    it('renders headings, bold/italic, links, lists, blockquotes, and syntax-highlighted code blocks', () => {
      const md = `# Main Heading

Paragraph with **bold** and *italic* plus \`inlineCode()\`.

> Helpful quote

- Item One
- Item Two

[MDN Docs](https://developer.mozilla.org)

\`\`\`javascript
const total = 40 + 2;
\`\`\``;

      const { container } = render(<MarkdownPreview content={md} />);
      expect(screen.getByRole('heading', { level: 1, name: 'Main Heading' })).toBeInTheDocument();
      expect(screen.getByText('bold').tagName).toBe('STRONG');
      expect(screen.getByText('italic').tagName).toBe('EM');
      expect(screen.getByText('inlineCode()')).toHaveClass('inline-code');
      expect(screen.getByText('Helpful quote')).toBeInTheDocument();
      expect(screen.getByText('Item One')).toBeInTheDocument();

      const link = screen.getByRole('link', { name: 'MDN Docs' });
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');

      expect(screen.getByText('javascript')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /copy code snippet/i })).toBeInTheDocument();
      expect(container.querySelector('.code-block-wrapper')).toBeInTheDocument();
    });

    it('blocks raw HTML scripts and dangerous javascript: URLs (XSS protection)', () => {
      const malicious = `<script>window.__xss = true;</script>
<img src="x" onerror="window.__xss = true" />
[Click Evil](javascript:alert(1))`;

      const { container } = render(<MarkdownPreview content={malicious} />);
      expect(container.querySelector('script')).toBeNull();
      expect(container.querySelector('img')).toBeNull();
      const anchors = container.querySelectorAll('a');
      anchors.forEach((a) => {
        expect(a.getAttribute('href') || '').not.toMatch(/^javascript:/i);
      });
      expect(window.__xss).toBeUndefined();
    });
  });

  describe('AuthForm Validation & AuthContext', () => {
    it('validates registration form fields including password mismatch', async () => {
      const user = userEvent.setup();
      renderWithProviders(<Register />, ['/register']);

      await user.type(screen.getByLabelText(/full name/i), 'A');
      await user.type(screen.getByLabelText(/email address/i), 'bad-email');
      await user.type(screen.getByLabelText(/^password$/i), '123');
      await user.type(screen.getByLabelText(/confirm password/i), '456');
      await user.click(screen.getByRole('button', { name: /create account/i }));

      expect(await screen.findByText(/at least 2 characters/i)).toBeInTheDocument();
      expect(screen.getByText(/valid email address/i)).toBeInTheDocument();
      expect(screen.getByText(/at least 6 characters/i)).toBeInTheDocument();
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
      expect(api.post).not.toHaveBeenCalled();
    });

    it('validates login form and displays API errors cleanly', async () => {
      const user = userEvent.setup();
      api.post.mockRejectedValueOnce({
        response: { data: { message: 'Invalid email or password.' } },
      });

      renderWithProviders(<Login />, ['/login']);

      await user.click(screen.getByRole('button', { name: /log in/i }));
      expect(await screen.findByText(/email is required/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();

      await user.type(screen.getByLabelText(/email address/i), 'user@example.com');
      await user.type(screen.getByLabelText(/password/i), 'wrongpass');
      await user.click(screen.getByRole('button', { name: /log in/i }));

      expect(await screen.findByText(/invalid email or password/i)).toBeInTheDocument();
    });

    it('restores session via /api/auth/me and clears invalid tokens', async () => {
      localStorage.setItem(TOKEN_STORAGE_KEY, 'expired-or-invalid-token');
      api.get.mockRejectedValueOnce(new Error('Unauthorized'));

      renderWithProviders(
        <Routes>
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <div>Private Dashboard Content</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<div>Login Page Redirect</div>} />
        </Routes>,
        ['/dashboard']
      );

      expect(await screen.findByText('Login Page Redirect')).toBeInTheDocument();
      expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
    });
  });

  describe('Feed, Search, Empty & Error States', () => {
    it('renders published articles from API and queries backend when searching', async () => {
      const user = userEvent.setup();
      api.get.mockImplementation((url, config) => {
        if (url === '/tags') {
          return Promise.resolve({
            data: { tags: [{ _id: 't1', name: 'javascript', slug: 'javascript', postCount: 1 }] },
          });
        }
        if (url === '/posts' && config?.params?.search === 'express') {
          return Promise.resolve({
            data: {
              posts: [],
              pagination: { page: 1, limit: 12, total: 0, totalPages: 0 },
            },
          });
        }
        return Promise.resolve({
          data: {
            posts: [
              {
                _id: 'p1',
                title: 'Deep Dive into JavaScript Closures',
                slug: 'deep-dive-js-closures',
                excerpt: 'Understand lexical scoping and closures clearly.',
                content: 'Understand lexical scoping and closures clearly.',
                publishedAt: '2026-12-01T10:00:00.000Z',
                author: { _id: 'u1', name: 'Priya Nair', avatarUrl: '' },
                tags: [{ _id: 't1', name: 'javascript', slug: 'javascript' }],
              },
            ],
            pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
          },
        });
      });

      renderWithProviders(<Feed />, ['/']);

      expect(await screen.findByText('Deep Dive into JavaScript Closures')).toBeInTheDocument();
      expect(screen.getByText('Priya Nair')).toBeInTheDocument();

      const searchInput = screen.getByLabelText(/search articles/i);
      await user.type(searchInput, 'express');
      await user.click(screen.getByRole('button', { name: /^search$/i }));

      expect(await screen.findByText(/no matching articles/i)).toBeInTheDocument();
      expect(api.get).toHaveBeenCalledWith(
        '/posts',
        expect.objectContaining({ params: expect.objectContaining({ search: 'express' }) })
      );
    });

    it('renders user-friendly error message when feed request fails', async () => {
      api.get.mockImplementation((url) => {
        if (url === '/tags') return Promise.resolve({ data: { tags: [] } });
        return Promise.reject({ response: { data: { message: 'Database unavailable.' } } });
      });

      renderWithProviders(<Feed />, ['/']);
      expect(await screen.findByText('Database unavailable.')).toBeInTheDocument();
    });
  });

  describe('Dashboard & Mobile Navigation', () => {
    it('displays real stats from /api/posts/mine and deletes after confirmation modal', async () => {
      const user = userEvent.setup();
      localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-token');

      api.get.mockImplementation((url) => {
        if (url === '/auth/me') {
          return Promise.resolve({
            data: { user: { _id: 'u1', name: 'Aarav Mehta', email: 'aarav@example.com' } },
          });
        }
        if (url === '/posts/mine') {
          return Promise.resolve({
            data: {
              posts: [
                {
                  _id: 'p1',
                  title: 'My Draft Article',
                  slug: 'my-draft-article',
                  status: 'draft',
                  excerpt: 'Draft summary',
                  updatedAt: '2026-12-01T10:00:00.000Z',
                  tags: [],
                },
                {
                  _id: 'p2',
                  title: 'My Published Article',
                  slug: 'my-published-article',
                  status: 'published',
                  excerpt: 'Published summary',
                  publishedAt: '2026-12-02T10:00:00.000Z',
                  tags: [],
                },
              ],
            },
          });
        }
        return Promise.resolve({ data: {} });
      });
      api.delete.mockResolvedValueOnce({ data: { success: true } });

      renderWithProviders(<Dashboard />, ['/dashboard']);

      expect(await screen.findByText('My Draft Article')).toBeInTheDocument();
      expect(screen.getByTestId('stat-total')).toHaveTextContent('2');
      expect(screen.getByTestId('stat-published')).toHaveTextContent('1');
      expect(screen.getByTestId('stat-drafts')).toHaveTextContent('1');

      const deleteButtons = screen.getAllByRole('button', { name: /^delete$/i });
      await user.click(deleteButtons[0]);

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /delete post/i }));

      await waitFor(() => {
        expect(api.delete).toHaveBeenCalledWith('/posts/p1');
        expect(screen.queryByText('My Draft Article')).not.toBeInTheDocument();
      });
      expect(screen.getByTestId('stat-total')).toHaveTextContent('1');
    });

    it('toggles mobile navigation drawer cleanly', async () => {
      const user = userEvent.setup();
      renderWithProviders(<Navbar />, ['/']);

      const toggleBtn = screen.getByRole('button', { name: /open navigation menu/i });
      await user.click(toggleBtn);
      expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('navigation', { name: /mobile navigation/i })).toBeInTheDocument();
    });
  });
});
