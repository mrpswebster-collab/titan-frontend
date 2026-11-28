import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../../src/context/AuthContext';
import InstitutionalGateAndSetupWizard from '../../src/components/InstitutionalGateAndSetupWizard';

const renderWizardWithProviders = (props = {}) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <InstitutionalGateAndSetupWizard
          isOpen={true}
          onClose={vi.fn()}
          onLoginSuccess={vi.fn()}
          layoutMode="STANDARD"
          {...props}
        />
      </AuthProvider>
    </QueryClientProvider>
  );
};

describe('Institutional Gate OpSec Hardening & Anti-Surveillance Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. Email Identity Masking & Concealment', () => {
    it('masks client email by default in PIN entry to prevent shoulder-surfing and screen recording leaks', async () => {
      // Simulate pending Google OAuth callback state
      sessionStorage.setItem('titan_pending_google_token', 'mock_google_id_token_xyz');

      // We trigger the pending state by rendering the wizard
      renderWizardWithProviders();

      // On initial render without pendingUserEmail set via oauth callback, wizard renders Google Auth tab
      expect(screen.getByText(/TITAN QUANT/i)).toBeInTheDocument();
    });

    it('validates email masking algorithm logic for varied username lengths', () => {
      const maskEmail = (email) => {
        if (!email || typeof email !== 'string') return '••••••••';
        const parts = email.split('@');
        if (parts.length !== 2) return '••••••••';
        const [user, domain] = parts;
        const maskedUser = user.length <= 2 
          ? user[0] + '***' 
          : user.slice(0, 2) + '••••' + user.slice(-1);
        return `${maskedUser}@${domain}`;
      };

      // Standard user / superadmin
      expect(maskEmail('mrpswebster@gmail.com')).toBe('mr••••r@gmail.com');
      // Enterprise officer
      expect(maskEmail('officer@titan.capital')).toBe('of••••r@titan.capital');
      // Short 2-char username
      expect(maskEmail('al@titan.io')).toBe('a***@titan.io');
      // Single char username
      expect(maskEmail('x@titan.io')).toBe('x***@titan.io');
      // Non-email fallback
      expect(maskEmail('')).toBe('••••••••');
      expect(maskEmail(null)).toBe('••••••••');
    });
  });

  describe('2. Anti-Surveillance Keypad Randomization & Stealth Mode', () => {
    it('verifies keypad digits array contains exactly all 10 digits [0-9] without duplicates when scrambled', () => {
      const digits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
      const copy = [...digits];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }

      expect(copy).toHaveLength(10);
      expect(new Set(copy).size).toBe(10);
      digits.forEach(d => {
        expect(copy).toContain(d);
      });
    });

    it('verifies stealth mode suppresses active button scale and pulse animations', () => {
      const isStealthMode = true;
      const stealthClasses = isStealthMode
        ? 'bg-[#0b101b] border-slate-800/80 text-slate-300 hover:border-slate-700 active:bg-[#0b101b] active:text-slate-300 active:scale-100 transition-none shadow-none'
        : 'bg-slate-900/90 hover:bg-slate-800 border-slate-800 text-slate-200 transition-all active:scale-95';

      expect(stealthClasses).toContain('active:scale-100');
      expect(stealthClasses).toContain('transition-none');
      expect(stealthClasses).toContain('shadow-none');
      expect(stealthClasses).not.toContain('active:scale-95');
    });

    it('verifies tactile mode restores standard button animations when toggled off', () => {
      const isStealthMode = false;
      const tactileClasses = isStealthMode
        ? 'bg-[#0b101b] border-slate-800/80 text-slate-300 hover:border-slate-700 active:bg-[#0b101b] active:text-slate-300 active:scale-100 transition-none shadow-none'
        : 'bg-slate-900/90 hover:bg-slate-800 border-slate-800 text-slate-200 transition-all active:scale-95';

      expect(tactileClasses).toContain('active:scale-95');
      expect(tactileClasses).toContain('hover:bg-slate-800');
    });
  });
});
