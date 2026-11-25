import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { hasAdminPrivilege, AuthProvider, useAuth } from '../../src/context/AuthContext';
import { queryClient } from '../../src/lib/queryClient';

// Test consumer component
const AuthConsumer = () => {
  const { user, isAdmin, role, signOut } = useAuth();
  return (
    <div>
      <span data-testid="is-admin">{isAdmin ? 'ADMIN_PRIVILEGED' : 'STANDARD_CLIENT'}</span>
      <span data-testid="user-role">{role}</span>
      <button onClick={signOut}>Sign Out Enclave</button>
    </div>
  );
};

describe('Cryptographic RBAC & Session Sanitation (Unit)', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  describe('hasAdminPrivilege', () => {
    it('grants admin privilege ONLY when app_metadata.role is SUPERADMIN or ADMIN', () => {
      expect(hasAdminPrivilege({ app_metadata: { role: 'SUPERADMIN' } })).toBe(true);
      expect(hasAdminPrivilege({ app_metadata: { role: 'ADMIN' } })).toBe(true);
    });

    it('rejects user_metadata role spoofing (client-controlled claim)', () => {
      // Attacker attempts to forge role in client-editable user_metadata
      const spoofedUser = {
        email: 'attacker@evil.com',
        user_metadata: { role: 'SUPERADMIN' },
        app_metadata: { role: 'CLIENT' }
      };
      expect(hasAdminPrivilege(spoofedUser)).toBe(false);
    });

    it('rejects hardcoded email without valid cryptographic app_metadata claims', () => {
      const legacyEmailUser = {
        email: 'mrpswebster@gmail.com',
        app_metadata: { role: 'CLIENT' }
      };
      expect(hasAdminPrivilege(legacyEmailUser)).toBe(false);

      const emailOnlyUser = {
        email: 'mrpswebster@gmail.com'
      };
      expect(hasAdminPrivilege(emailOnlyUser)).toBe(false);
    });

    it('handles null, undefined, or malformed user objects safely', () => {
      expect(hasAdminPrivilege(null)).toBe(false);
      expect(hasAdminPrivilege(undefined)).toBe(false);
      expect(hasAdminPrivilege({})).toBe(false);
      expect(hasAdminPrivilege('string-user')).toBe(false);
    });
  });

  describe('Zero-Leak Session Teardown on SignOut', () => {
    it('purges queryClient RAM cache and flushes local/session storage upon signOut', async () => {
      const clearSpy = vi.spyOn(queryClient, 'clear');

      localStorage.setItem('titan_user_session', JSON.stringify({ email: 'test@titanquant.internal' }));
      sessionStorage.setItem('temp_secret', 'sensitive_market_data');

      render(
        <AuthProvider>
          <AuthConsumer />
        </AuthProvider>
      );

      const signOutButton = screen.getByRole('button', { name: /Sign Out Enclave/i });

      await act(async () => {
        signOutButton.click();
      });

      // Assert zero-leak teardown invariants
      expect(clearSpy).toHaveBeenCalled();
      expect(localStorage.getItem('titan_user_session')).toBeNull();
      expect(sessionStorage.getItem('temp_secret')).toBeNull();
    });
  });
});
