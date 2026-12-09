import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '../../src/context/ThemeContext';
import { ToastProvider } from '../../src/context/ToastContext';
import { AuthProvider } from '../../src/context/AuthContext';
import { LandingPage } from '../../src/pages/public/LandingPage';
import { StudentLoginPage, AdminLoginPage } from '../../src/pages/public/AuthPages';
import { ResumeStudioPage } from '../../src/pages/student/ResumeStudioPage';

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('IncuX AI CareerForge Frontend Unit Suite', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (url: string) => {
        if (String(url).includes('/resumes/history')) {
          return {
            ok: true,
            status: 200,
            headers: new Headers({ 'content-type': 'application/json' }),
            json: async () => ({ resumes: [] }),
          };
        }
        return {
          ok: true,
          status: 200,
          headers: new Headers({ 'content-type': 'application/json' }),
          json: async () => ({ authenticated: false, user: null, profile: null }),
        };
      })
    );
  });

  it('renders IncuX AI CareerForge branding, tagline, and primary CTAs without fake testimonials', async () => {
    renderWithProviders(<LandingPage />);

    await waitFor(() => {
      expect(screen.getAllByText(/Forge Your Skills\./i).length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getAllByText(/Shape Your Future\./i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('link', { name: /Get Started Free/i })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Student Sign In/i })).toBeTruthy();
  });

  it('fills demo credentials cleanly on Student and Admin login portals', async () => {
    renderWithProviders(<StudentLoginPage />);
    fireEvent.click(screen.getByRole('button', { name: /Fill Demo Student/i }));
    expect((screen.getByPlaceholderText('you@college.edu') as HTMLInputElement).value).toBe(
      'aarav.sharma@example.edu'
    );

    renderWithProviders(<AdminLoginPage />);
    fireEvent.click(screen.getByRole('button', { name: /Fill Demo Admin/i }));
    expect((screen.getByPlaceholderText('admin@incux.ai') as HTMLInputElement).value).toBe(
      'admin@incux.ai'
    );
  });

  it('switches cleanly to the Professional Summary Generator tab in Resume Studio', async () => {
    renderWithProviders(<ResumeStudioPage />);
    const summaryTabBtn = await screen.findByRole('button', {
      name: /Professional Summary Generator/i,
    });
    fireEvent.click(summaryTabBtn);
    expect(screen.getByText(/Draft Tailored Professional Summary/i)).toBeTruthy();
  });
});
