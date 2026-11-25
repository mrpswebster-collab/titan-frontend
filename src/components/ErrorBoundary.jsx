import React from 'react';
import { logSecurityEvent } from '../lib/telemetry';
import { queryClient } from '../lib/queryClient';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, incidentId: null };
  }

  static getDerivedStateFromError(error) {
    const incidentId = 'ERR-' + (
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 6)
    );
    return { hasError: true, error, incidentId };
  }

  componentDidCatch(error, errorInfo) {
    console.error('CRITICAL UI RENDER ERROR:', error, errorInfo);
    try {
      logSecurityEvent('UI_RENDER_CRASH', {
        incidentId: this.state.incidentId,
        message: error?.message || String(error),
        componentStack: errorInfo?.componentStack || ''
      });
    } catch (e) {}
  }

  handleReset = () => {
    try {
      if (queryClient) {
        queryClient.clear();
      }
      localStorage.removeItem('titan_user_session');
      localStorage.setItem('titan_layout_mode', 'STANDARD');
      sessionStorage.clear();
      if ('caches' in window) {
        caches.keys().then((names) => {
          names.forEach((name) => caches.delete(name));
        });
      }
    } catch (e) {}
    window.location.href = '/?ts=' + Date.now();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          backgroundColor: '#0a0e17',
          color: '#e2e8f0',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          fontFamily: 'system-ui, -apple-system, sans-serif'
        }}>
          <div style={{
            maxWidth: '560px',
            width: '100%',
            backgroundColor: '#111827',
            border: '1px solid #374151',
            borderRadius: '16px',
            padding: '32px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '36px', marginBottom: '16px' }}>⚡</div>
            <h1 style={{ fontSize: '20px', fontWeight: 'bold', color: '#10b981', margin: '0 0 8px 0' }}>
              TITAN Institutional Quant Enclave
            </h1>
            <p style={{ fontSize: '13px', color: '#9ca3af', marginBottom: '16px' }}>
              An unexpected render notice occurred. The recovery shield is active to protect your session.
            </p>

            {this.state.incidentId && (
              <div style={{
                display: 'inline-block',
                padding: '4px 10px',
                marginBottom: '16px',
                borderRadius: '6px',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                color: '#34d399',
                fontSize: '11px',
                fontFamily: 'monospace',
                fontWeight: '600'
              }}>
                Incident Reference: {this.state.incidentId}
              </div>
            )}

            {/* Sanitized error representation: raw stack frames and file paths strictly redacted */}
            <div style={{
              backgroundColor: '#030712',
              border: '1px solid #1f2937',
              borderRadius: '8px',
              padding: '12px',
              fontSize: '11px',
              fontFamily: 'monospace',
              color: '#f87171',
              textAlign: 'left',
              overflowX: 'auto',
              marginBottom: '24px',
              maxHeight: '120px'
            }}>
              {this.state.error?.message || 'Quantitative render fault occurred'}
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                onClick={this.handleReset}
                style={{
                  backgroundColor: '#10b981',
                  color: '#030712',
                  border: 'none',
                  borderRadius: '10px',
                  padding: '10px 20px',
                  fontSize: '13px',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                Reset Session & Reload
              </button>
              <button
                onClick={() => {
                  try {
                    localStorage.setItem('titan_layout_mode', 'STANDARD');
                  } catch (e) {}
                  window.location.href = '/?mode=STANDARD&ts=' + Date.now();
                }}
                style={{
                  backgroundColor: '#1f2937',
                  color: '#e2e8f0',
                  border: '1px solid #374151',
                  borderRadius: '10px',
                  padding: '10px 20px',
                  fontSize: '13px',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                Switch to Standard Mode
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
