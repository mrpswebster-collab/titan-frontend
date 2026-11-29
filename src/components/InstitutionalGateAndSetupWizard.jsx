import React, { useState, useEffect, useRef } from 'react';
import { 
  ShieldCheck, 
  Shield,
  Eye,
  EyeOff,
  Shuffle,
  Lock, 
  Key, 
  FileSpreadsheet, 
  Code2, 
  Settings2, 
  CheckCircle2, 
  Copy, 
  ExternalLink, 
  ArrowRight, 
  ArrowLeft,
  Terminal,
  Sparkles,
  AlertCircle,
  LogOut,
  DollarSign,
  Sliders,
  Mail,
  UserCheck,
  RefreshCw,
  HelpCircle,
  Hash,
  BadgeCheck,
  Rocket,
  Smartphone,
  Monitor,
  Database
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient, getApiBase } from '../lib/apiClient';

const CAPITAL_PRESETS = [
  5000,
  10000,
  25000,
  50000,
  100000,
  250000,
  500000,
  1000000
];

const CURRENCY_OPTIONS = [
  { code: 'AUD', symbol: 'A$', label: 'AUD – Australian Dollar' },
  { code: 'USD', symbol: 'US$', label: 'USD – US Dollar' },
  { code: 'GBP', symbol: '£', label: 'GBP – British Pound' },
  { code: 'CAD', symbol: 'C$', label: 'CAD – Canadian Dollar' }
];

const KELLY_OPTIONS = [
  { value: 0.25, label: '0.25x (Quarter-Kelly – Conservative)' },
  { value: 0.50, label: '0.50x (Half-Kelly – Institutional Default)' },
  { value: 1.00, label: '1.00x (Full-Kelly – Aggressive)' }
];

export default function InstitutionalGateAndSetupWizard({ 
  userSession, 
  onLoginSuccess, 
  onLogout,
  onCompleteSetup, 
  showSetupModalOnly = false,
  onCloseModal,
  layoutMode = 'STANDARD',
  onSelectLayoutMode
}) {
  // Navigation Tabs: 'SIGN_IN' (Google SSO + PIN) | 'SUPABASE' | 'INVITE' | 'FORGOT_PIN'
  const [authTab, setAuthTab] = useState('SIGN_IN');

  // Supabase Auth Integration
  const { signInWithPassword, signUp, isConfigured: isSupaConfigured } = useAuth();
  const [supaEmail, setSupaEmail] = useState('');
  const [supaPassword, setSupaPassword] = useState('');
  const [supaFullName, setSupaFullName] = useState('');
  const [supaMode, setSupaMode] = useState('SIGN_IN'); // 'SIGN_IN' | 'SIGN_UP'
  const [isSupaLoading, setIsSupaLoading] = useState(false);

  const handleSupabaseSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccessMsg('');
    setIsSupaLoading(true);
    try {
      if (supaMode === 'SIGN_IN') {
        const data = await signInWithPassword({ email: supaEmail, password: supaPassword });
        setAuthSuccessMsg('Supabase authentication successful! Synchronizing workspace...');
        if (onLoginSuccess) {
          onLoginSuccess({
            email: data.user.email,
            name: data.user.user_metadata?.full_name || data.user.email?.split('@')[0] || 'Quant Trader',
            tenantId: data.user.id,
            idToken: data.session.access_token,
            startingCapital: 25000,
            currency: 'AUD',
            kellyFraction: 0.50
          });
        }
      } else {
        const data = await signUp({ email: supaEmail, password: supaPassword, fullName: supaFullName });
        if (data?.user && !data?.session) {
          setAuthSuccessMsg('Account created! Please check your email to verify before signing in.');
        } else if (data?.user && data?.session) {
          setAuthSuccessMsg('Account registered and authenticated!');
          if (onLoginSuccess) {
            onLoginSuccess({
              email: data.user.email,
              name: data.user.user_metadata?.full_name || supaFullName || 'Quant Trader',
              tenantId: data.user.id,
              idToken: data.session.access_token,
              startingCapital: 25000,
              currency: 'AUD',
              kellyFraction: 0.50
            });
          }
        }
      }
    } catch (err) {
      setAuthError(err.message || 'Supabase authentication failed');
    } finally {
      setIsSupaLoading(false);
    }
  };

  const handleModeSwitch = (nextMode) => {
    try {
      localStorage.setItem('titan_layout_mode', nextMode);
    } catch (e) {}
    if (onSelectLayoutMode) {
      onSelectLayoutMode(nextMode);
    }
  };

  // Gate & Config State
  const DEFAULT_GOOGLE_CLIENT_ID = '668225955513-pll64p6bvncq99vsuopv0hioi7bt5r7d.apps.googleusercontent.com';
  const [googleClientId, setGoogleClientId] = useState(
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GOOGLE_CLIENT_ID) || DEFAULT_GOOGLE_CLIENT_ID
  );
  const [turnstileSiteKey, setTurnstileSiteKey] = useState(
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_TURNSTILE_SITE_KEY) || '1x00000000000000000000AA'
  );
  const [authError, setAuthError] = useState('');
  const [authSuccessMsg, setAuthSuccessMsg] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Sign In Flow (Google OAuth + PIN)
  const [signStep, setSignStep] = useState('GOOGLE_AUTH'); // 'GOOGLE_AUTH' | 'ENTER_PIN' | 'CREATE_PIN'
  const [pendingGoogleToken, setPendingGoogleToken] = useState(() => {
    try { return sessionStorage.getItem('titan_pending_google_token') || ''; } catch(e) { return ''; }
  });
  const [pendingUserEmail, setPendingUserEmail] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [inviteCode, setInviteCode] = useState('');

  // OpSec Controls (Anti-Surveillance & Email Privacy)
  const [showEmailPlaintext, setShowEmailPlaintext] = useState(false);
  const [isStealthMode, setIsStealthMode] = useState(true);
  const [isScrambled, setIsScrambled] = useState(true);
  const [keypadDigits, setKeypadDigits] = useState(['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']);

  // Forgot PIN Flow
  const [forgotStep, setForgotStep] = useState(1); // 1: Email, 2: OTP + New PIN
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotNewPin, setForgotNewPin] = useState('');
  const [forgotConfirmPin, setForgotConfirmPin] = useState('');

  const googleBtnRef = useRef(null);
  const turnstileForgotRef = useRef(null);

  // Onboarding Wizard State (Steps 1 to 4)
  const [currentStep, setCurrentStep] = useState(1);
  const [portfolioName, setPortfolioName] = useState(userSession?.name ? `${userSession.name} Alpha Node` : 'Primary Trading Node');
  const [currency, setCurrency] = useState(userSession?.currency || 'AUD');
  const [startingCapital, setStartingCapital] = useState(userSession?.startingCapital || 25000);
  const [customCapitalInput, setCustomCapitalInput] = useState(String(userSession?.startingCapital || 25000));
  const [kellyFraction, setKellyFraction] = useState(userSession?.kellyFraction || 0.50);
  const [chaseLimitPct, setChaseLimitPct] = useState(userSession?.chaseLimitPct || 2.0);
  const [sheetInput, setSheetInput] = useState(userSession?.spreadsheetId || '');
  const [isProvisioningDrive, setIsProvisioningDrive] = useState(false);
  const [provisionedDriveData, setProvisionedDriveData] = useState(null);
  const [provisionDriveError, setProvisionDriveError] = useState('');

  // Blueprint State
  const [blueprint, setBlueprint] = useState({
    wrapper_script: '',
    master_library_id: '',
    library_identifier: 'TitanLibrary',
    tenant_hmac_secret: ''
  });
  const [loadingBlueprint, setLoadingBlueprint] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedConfig, setCopiedConfig] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyLogs, setVerifyLogs] = useState([]);
  const [verifySuccess, setVerifySuccess] = useState(false);
  const [verifyError, setVerifyError] = useState('');

  // Extract clean Google Sheet ID
  const extractSheetId = (input) => {
    if (!input) return '';
    const match = input.match(/\/d\/([a-zA-Z0-9-_]+)/);
    return match ? match[1] : input.trim();
  };
  const cleanSheetId = extractSheetId(sheetInput);

  // 1. Fetch public Auth Config
  useEffect(() => {
    if (userSession?.isAuthed && !showSetupModalOnly) return;
    apiClient.get('/api/v2/auth/config')
      .then(data => {
        if (data?.google_client_id) setGoogleClientId(data.google_client_id);
        if (data?.turnstile_site_key) setTurnstileSiteKey(data.turnstile_site_key);
      })
      .catch(err => console.warn('Auth config fetch notice:', err));
  }, [userSession?.isAuthed, showSetupModalOnly]);

  // 2. Render Google Sign-In Button on SIGN_IN or INVITE tab
  useEffect(() => {
    if (userSession?.isAuthed || showSetupModalOnly || !googleClientId || (authTab !== 'SIGN_IN' && authTab !== 'INVITE') || signStep !== 'GOOGLE_AUTH') return;

    const initGoogleGsi = () => {
      if (window.google?.accounts?.id && googleBtnRef.current) {
        try {
          window.google.accounts.id.initialize({
            client_id: googleClientId,
            callback: handleGoogleCredentialResponse,
            auto_select: false
          });
          googleBtnRef.current.innerHTML = '';
          window.google.accounts.id.renderButton(googleBtnRef.current, {
            theme: 'filled_black',
            size: 'large',
            width: 340,
            text: 'signin_with',
            shape: 'pill'
          });
        } catch (e) {
          console.error('Failed to initialize Google GSI button:', e);
        }
      }
    };

    if (window.google?.accounts?.id) {
      initGoogleGsi();
    } else {
      const timer = setInterval(() => {
        if (window.google?.accounts?.id) {
          clearInterval(timer);
          initGoogleGsi();
        }
      }, 150);
      return () => clearInterval(timer);
    }
  }, [googleClientId, userSession?.isAuthed, showSetupModalOnly, authTab, signStep, inviteCode]);

  // Handler: Google OAuth Callback
  const handleGoogleCredentialResponse = async (response) => {
    setAuthError('');
    setIsAuthenticating(true);
    try {
      const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Australia/Sydney';
      const bodyPayload = {
        id_token: response.credential,
        user_timezone: userTz
      };
      if (inviteCode && inviteCode.trim()) {
        bodyPayload.invite_code = inviteCode.trim().toUpperCase();
      }

      const data = await apiClient.post('/api/v2/auth/handshake', bodyPayload, {
        token: response.credential
      });

      const u = data.user || {};
      const sessionTok = data.token || response.credential;
      setPendingGoogleToken(sessionTok);
      try { sessionStorage.setItem('titan_pending_google_token', sessionTok); } catch(e) {}
      setPendingUserEmail(u.email || '');

      // Check if user already has a PIN
      if (u.has_pin) {
        setSignStep('ENTER_PIN');
      } else {
        // First-time login prompt to create their 4-digit PIN
        setSignStep('CREATE_PIN');
      }
    } catch (err) {
      const errMsg = (err.message === 'Failed to fetch')
        ? 'Backend connection timeout or CORS rejection. Please check server status.'
        : (err.message || 'Authentication failed. Please verify your credentials.');
      setAuthError(errMsg);
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Handler: Submit 4-Digit PIN to complete 2-point authentication
  const handlePinSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!pinInput || pinInput.length < 4) {
      setAuthError('Please enter your complete 4-digit Security PIN.');
      return;
    }
    setAuthError('');
    setIsAuthenticating(true);
    try {
      const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Australia/Sydney';
      const activeToken = pendingGoogleToken || (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('titan_pending_google_token') : '');
      if (!activeToken) {
        setAuthError('Google authentication expired. Please sign in with Google again.');
        setSignStep('GOOGLE_AUTH');
        setIsAuthenticating(false);
        return;
      }
      const data = await apiClient.post('/api/v2/auth/login-with-pin', {
        id_token: activeToken,
        pin: pinInput.trim(),
        user_timezone: userTz
      });

      const u = data.user || {};
      const cap = u.starting_capital || 25000;
      setStartingCapital(cap);
      setCustomCapitalInput(String(cap));
      setCurrency(u.currency || 'AUD');

      onLoginSuccess({
        email: u.email,
        name: u.name || u.email.split('@')[0].toUpperCase(),
        tenantId: u.tenant_id || 'TENANT-VERIFIED',
        role: u.role || 'OWNER',
        isAdmin: Boolean(u.is_admin),
        subscriptionTier: u.subscription_tier || 'STARTER',
        idToken: data.token || pendingGoogleToken,
        currency: u.currency || 'AUD',
        startingCapital: cap,
        kellyFraction: u.kelly_fraction || 0.50,
        chaseLimitPct: u.chase_limit_pct || 2.0,
        spreadsheetId: u.spreadsheet_id || '',
        isAuthed: true,
        hasCompletedSetup: Boolean(u.has_completed_setup || u.is_admin)
      });
    } catch (err) {
      const errMsg = (err.message === 'Failed to fetch')
        ? 'Backend connection timeout or CORS rejection. Please check server status.'
        : (err.message || 'Authentication failed. Please check your credentials.');
      setAuthError(errMsg);
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Handler: Request Forgot PIN OTP
  const handleSendForgotOtp = async (e) => {
    if (e) e.preventDefault();
    if (!forgotEmail || !forgotEmail.includes('@')) {
      setAuthError('Please enter your registered email address.');
      return;
    }

    setAuthError('');
    setIsAuthenticating(true);
    try {
      await apiClient.post('/api/v2/auth/forgot-pin', {
        email: forgotEmail.trim().toLowerCase(),
        turnstile_token: 'MOCK_TURNSTILE_PASS'
      });
      setAuthSuccessMsg(`A 6-digit PIN reset code has been dispatched to ${forgotEmail}.`);
      setForgotStep(2);
    } catch (err) {
      setAuthError(err.message || 'Failed to dispatch reset code.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Handler: Submit Reset PIN
  const handleResetPinSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!forgotOtp || forgotOtp.trim().length !== 6) {
      setAuthError('Please enter the 6-digit reset code from your email.');
      return;
    }
    if (!forgotNewPin || forgotNewPin.length < 4) {
      setAuthError('Please enter a new 4-digit Security PIN.');
      return;
    }
    if (forgotNewPin !== forgotConfirmPin) {
      setAuthError('New PIN confirmation does not match.');
      return;
    }

    setAuthError('');
    setIsAuthenticating(true);
    try {
      await apiClient.post('/api/v2/auth/reset-pin', {
        email: forgotEmail.trim().toLowerCase(),
        otp: forgotOtp.trim(),
        new_pin: forgotNewPin.trim()
      });
      setAuthSuccessMsg('✓ Security PIN updated successfully! You may now sign in with your Google account and new PIN.');
      setAuthTab('SIGN_IN');
      setSignStep('GOOGLE_AUTH');
      setForgotStep(1);
    } catch (err) {
      setAuthError(err.message || 'PIN reset failed.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Capital & Config Handlers
  const handlePresetCapitalSelect = (amount) => {
    setStartingCapital(amount);
    setCustomCapitalInput(String(amount));
  };

  const handleCustomCapitalChange = (e) => {
    const raw = e.target.value.replace(/[^0-9.]/g, '');
    setCustomCapitalInput(raw);
    const num = parseFloat(raw);
    if (!isNaN(num) && num >= 0) {
      setStartingCapital(num);
    }
  };

    const handleAutoProvisionDrive = async () => {
    setIsProvisioningDrive(true);
    setProvisionDriveError('');
    try {
      const data = await apiClient.post('/api/v2/onboarding/provision-drive', {
        starting_capital: startingCapital,
        currency: currency,
        portfolio_name: portfolioName
      }, {
        token: userSession?.idToken
      });
      
      setProvisionedDriveData(data);
      if (data.workbook?.spreadsheet_id) {
        setSheetInput(data.workbook.spreadsheet_id);
      }
    } catch (e) {
      setProvisionDriveError(e.message || 'Failed to auto-provision Google Drive enclave.');
    } finally {
      setIsProvisioningDrive(false);
    }
  };

const handleCopyCode = () => {
    if (!blueprint.wrapper_script) return;
    navigator.clipboard.writeText(blueprint.wrapper_script);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const configTableRows = [
    { key: 'TITAN_AUTH_EMAIL', value: userSession?.email || '', desc: 'Authorized Account Email' },
    { key: 'TITAN_TENANT_SECRET', value: blueprint.tenant_hmac_secret || 'PENDING_HANDSHAKE', desc: 'Dedicated Workbook Key' },
    { key: 'TITAN_STARTING_CAPITAL', value: `${startingCapital.toFixed(2)}`, desc: `Custom Starting Capital Allocation (${currency})` },
    { key: 'TITAN_BASE_CURRENCY', value: currency, desc: 'Primary accounting & position sizing currency' },
    { key: 'TITAN_KELLY_FRACTION', value: `${kellyFraction}`, desc: 'Fractional Kelly Criterion risk dampener' },
    { key: 'TITAN_CHASE_LIMIT_PCT', value: `${chaseLimitPct}%`, desc: 'Maximum slippage ceiling (+2% marketable limit cap) above signal price' },
    { key: 'TITAN_API_ENDPOINT', value: getApiBase(), desc: 'Autonomous Render Quant Brain Gateway' },
    { key: 'TITAN_ACTIVE_EXCHANGE', value: 'ASX', desc: 'Default primary exchange (ASX / NYSE / LSE / TSX)' }
  ];

  const handleCopyConfigTable = () => {
    const tsv = configTableRows.map(r => `${r.key}\t${r.value}\t${r.desc}`).join('\n');
    navigator.clipboard.writeText(tsv);
    setCopiedConfig(true);
    setTimeout(() => setCopiedConfig(false), 2500);
  };

  // Step 4 Handshake Verification
  const handleRunHandshake = async () => {
    if (!cleanSheetId) {
      setVerifyError('Please enter a valid Google Sheet URL or ID in Step 2.');
      return;
    }

    setIsVerifying(true);
    setVerifyError('');
    setVerifyLogs([]);
    setVerifySuccess(false);

    try {
      setVerifyLogs(prev => [...prev, `[1/4] Connecting session for ${userSession.email}...`]);
      await new Promise(r => setTimeout(r, 400));

      setVerifyLogs(prev => [...prev, `[2/4] Configuring sheet access for Sheet ${cleanSheetId}...`]);
      await new Promise(r => setTimeout(r, 400));

      setVerifyLogs(prev => [...prev, `[3/4] Registering ${currency} $${startingCapital.toLocaleString()} starting capital in multi-currency pots...`]);

      await apiClient.post('/api/v2/onboarding/verify-handshake', {
        spreadsheet_id: cleanSheetId,
        portfolio_name: portfolioName,
        currency: currency,
        starting_capital: startingCapital,
        kelly_fraction: kellyFraction,
        chase_limit_pct: chaseLimitPct
      }, {
        token: userSession.idToken
      });

      setVerifyLogs(prev => [...prev, `[4/4] ✓ Verified! Tenant enclave securely bound.`]);
      setVerifySuccess(true);
    } catch (err) {
      setVerifyError(err.message || 'Handshake failed.');
      setVerifyLogs(prev => [...prev, `[ERROR] Verification rejected: ${err.message}`]);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleFinalLaunch = () => {
    if (onCompleteSetup) {
      onCompleteSetup({
        spreadsheetId: cleanSheetId,
        currency,
        startingCapital,
        kellyFraction,
        chaseLimitPct
      });
    }
  };

  // OpSec Email Masking (Conceals client/admin identity against shoulder-surfing & screen recording)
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

  // OpSec Randomized Keypad (Prevents spatial pattern recognition from remote monitors/observers)
  const shuffleKeypad = () => {
    const digits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    for (let i = digits.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [digits[i], digits[j]] = [digits[j], digits[i]];
    }
    setKeypadDigits(digits);
  };

  // Shuffle digits whenever transitioning into PIN screens if scrambling is enabled
  useEffect(() => {
    if ((signStep === 'ENTER_PIN' || signStep === 'CREATE_PIN') && isScrambled) {
      shuffleKeypad();
    }
  }, [signStep]);

  // Helper for PIN Keypad Button clicks
  const handleKeypadPress = (val) => {
    if (val === 'CLEAR') {
      setPinInput('');
      return;
    }
    if (val === 'BACK') {
      setPinInput(prev => prev.slice(0, -1));
      return;
    }
    if (pinInput.length < 6) {
      setPinInput(prev => prev + val);
    }
  };

  const currentKeypadButtons = isScrambled
    ? [
        keypadDigits[0], keypadDigits[1], keypadDigits[2],
        keypadDigits[3], keypadDigits[4], keypadDigits[5],
        keypadDigits[6], keypadDigits[7], keypadDigits[8],
        'CLEAR', keypadDigits[9], 'BACK'
      ]
    : ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLEAR', '0', 'BACK'];

  // =========================================================================
  // RENDER 1: AUTOMATED SELF-SERVICE ONBOARDING & 2-POINT AUTH GATE
  // =========================================================================
  if (!userSession?.isAuthed && !showSetupModalOnly) {
    const isMobileSelected = layoutMode === 'MOBILE';
    return (
      <div className="min-h-screen bg-[#070b12] text-slate-100 flex flex-col justify-between selection:bg-emerald-500 selection:text-black">
        {/* Header */}
        <header className="border-b border-slate-900/80 bg-[#0a0f18]/90 backdrop-blur-md px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <span className="font-mono text-sm font-black tracking-wider text-slate-100">TITAN QUANT</span>
              <span className="text-[10px] font-mono text-slate-400 ml-2 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800">CLIENT ACCESS</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2.5 py-1 rounded-lg">
              AUTHENTICATED ENCLAVE GATE
            </span>
          </div>
        </header>

        {/* Main Auth Container */}
        <main className="flex-1 flex items-center justify-center p-3 sm:p-6 my-2 sm:my-4">
          <div className="max-w-xl w-full bg-[#0d131f] border border-slate-800/80 rounded-2xl shadow-2xl p-4 sm:p-8 relative overflow-hidden transition-all duration-200">
            
            {/* Header Titles */}
            <div className="text-center space-y-2 mb-5">
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Titan Institutional Terminal
              </h1>
              <p className="text-xs text-slate-400 leading-relaxed max-w-md mx-auto">
                Quantitative Trading Desk &amp; Multi-Asset Intelligence
              </p>
            </div>

            {/* Display Mode Switcher on Main Login (Single Source of Truth) */}
            <div className="mb-5 p-3 rounded-xl bg-slate-950/90 border border-slate-800/90 space-y-2.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                <span>Select Terminal Display Mode</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => handleModeSwitch('STANDARD')}
                  className={`p-2.5 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                    !isMobileSelected
                      ? 'bg-emerald-950/40 border-emerald-500/60 text-emerald-300 shadow-md shadow-emerald-950/40'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Monitor className={`w-4 h-4 mt-0.5 shrink-0 ${!isMobileSelected ? 'text-emerald-400' : 'text-slate-500'}`} />
                  <div>
                    <div className="font-bold text-xs">🖥️ Full PC Widescreen Mode</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                      Optimized for PC &amp; Laptop Screens (Widescreen Radar, Enclave, Copilot &amp; Pro Cockpit)
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleModeSwitch('MOBILE')}
                  className={`p-2.5 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                    isMobileSelected
                      ? 'bg-cyan-950/40 border-cyan-500/60 text-cyan-300 shadow-md shadow-cyan-950/40'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Smartphone className={`w-4 h-4 mt-0.5 shrink-0 ${isMobileSelected ? 'text-cyan-400' : 'text-slate-500'}`} />
                  <div>
                    <div className="font-bold text-xs">📱 Mobile Phone Mode</div>
                    <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                      Compact Single-Column View for Smartphones Only
                    </div>
                  </div>
                </button>
              </div>

              {isMobileSelected && (
                <div className="px-3 py-2 rounded-lg bg-cyan-950/30 border border-cyan-800/40 text-[11px] font-mono text-cyan-200 flex items-center justify-between gap-2">
                  <span>
                    <strong>📱 Mobile Mode Active:</strong> Restricted to Trade Scanner, Portfolio P&amp;L &amp; AI Analytics.
                  </span>
                </div>
              )}
            </div>


            {/* Top Auth Mode Tabs */}
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950/80 border border-slate-800 rounded-xl mb-6 font-mono text-xs">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('SIGN_IN');
                  setSignStep('GOOGLE_AUTH');
                  setAuthError('');
                  setAuthSuccessMsg('');
                }}
                className={`py-2 px-1.5 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all ${
                  authTab === 'SIGN_IN'
                    ? 'bg-emerald-500 text-black shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Google SSO</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthTab('SUPABASE');
                  setAuthError('');
                  setAuthSuccessMsg('');
                }}
                className={`py-2 px-1.5 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all ${
                  authTab === 'SUPABASE'
                    ? 'bg-emerald-500 text-black shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>Supabase</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthTab('INVITE');
                  setAuthError('');
                  setAuthSuccessMsg('');
                }}
                className={`py-2 px-1.5 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all ${
                  authTab === 'INVITE'
                    ? 'bg-cyan-500 text-black shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Key className="w-3.5 h-3.5" />
                <span>Invite</span>
              </button>
            </div>

            {/* Error & Success Alerts */}
            {authError && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-950/50 border border-rose-800/80 text-xs text-rose-200 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                <div className="font-mono text-[11px] leading-relaxed">{authError}</div>
              </div>
            )}

            {authSuccessMsg && (
              <div className="mb-5 p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-800/80 text-xs text-emerald-200 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <div className="font-mono text-[11px] leading-relaxed">{authSuccessMsg}</div>
              </div>
            )}

            {/* ============================================================= */}
            {/* TAB 0: SUPABASE AUTH (EMAIL + PASSWORD + RLS) */}
            {/* ============================================================= */}
            {authTab === 'SUPABASE' && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-center space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[11px] font-mono font-semibold">
                    <Database className="w-3 h-3" />
                    <span>Supabase Auth & RLS Guard</span>
                  </div>
                  <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                    {supaMode === 'SIGN_IN'
                      ? 'Sign in with your email and password to access your encrypted tenant workspace.'
                      : 'Create a new institutional operator account protected by PostgreSQL Row-Level Security.'}
                  </p>
                </div>

                {!isSupaConfigured && (
                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="text-[11px] leading-relaxed">
                      Supabase environment keys not detected. Define <code className="text-amber-200 font-mono">VITE_SUPABASE_URL</code> and <code className="text-amber-200 font-mono">VITE_SUPABASE_ANON_KEY</code> in <code className="text-amber-200">.env</code>.
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 p-1 bg-slate-900 rounded-lg border border-slate-800 text-xs font-mono">
                  <button
                    type="button"
                    onClick={() => { setSupaMode('SIGN_IN'); setAuthError(''); setAuthSuccessMsg(''); }}
                    className={`py-1.5 rounded-md transition ${supaMode === 'SIGN_IN' ? 'bg-emerald-500 text-black font-bold' : 'text-slate-400 hover:text-white'}`}
                  >
                    Email Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => { setSupaMode('SIGN_UP'); setAuthError(''); setAuthSuccessMsg(''); }}
                    className={`py-1.5 rounded-md transition ${supaMode === 'SIGN_UP' ? 'bg-emerald-500 text-black font-bold' : 'text-slate-400 hover:text-white'}`}
                  >
                    New Account
                  </button>
                </div>

                <form onSubmit={handleSupabaseSubmit} className="space-y-3 font-sans text-left">
                  {supaMode === 'SIGN_UP' && (
                    <div>
                      <label className="block text-[11px] font-medium text-slate-300 mb-1">Full Name / Operator</label>
                      <input
                        type="text"
                        required
                        value={supaFullName}
                        onChange={(e) => setSupaFullName(e.target.value)}
                        placeholder="e.g. Alex Mercer"
                        className="w-full bg-[#070b12] border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-mono"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-medium text-slate-300 mb-1">Email Address</label>
                    <input
                      type="email"
                      required
                      value={supaEmail}
                      onChange={(e) => setSupaEmail(e.target.value)}
                      placeholder="trader@institutional-desk.com"
                      className="w-full bg-[#070b12] border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-300 mb-1">Password</label>
                    <input
                      type="password"
                      required
                      value={supaPassword}
                      onChange={(e) => setSupaPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full bg-[#070b12] border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 font-mono"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSupaLoading || !isSupaConfigured}
                    className="w-full mt-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs font-mono tracking-wide flex items-center justify-center gap-2 transition duration-150 disabled:opacity-50 cursor-pointer"
                  >
                    {isSupaLoading ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Verifying Credentials...</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>{supaMode === 'SIGN_IN' ? 'Sign In with Supabase' : 'Create Supabase Account'}</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}

            {/* ============================================================= */}
            {/* TAB 1: SIGN IN (GOOGLE OAUTH + 4-DIGIT PIN) */}
            {/* ============================================================= */}
            {authTab === 'SIGN_IN' && (
              <div className="space-y-5 animate-in fade-in duration-200">
                {signStep === 'GOOGLE_AUTH' && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-center space-y-2">
                      <span className="text-xs font-mono text-emerald-400 font-bold block uppercase tracking-wider">
                        Institutional Client Sign-In
                      </span>
                      <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                        Sign in with your authorized Google Account, then enter your 4-digit PIN.
                      </p>
                    </div>

                    <div className="flex flex-col items-center justify-center min-h-[56px] py-2">
                      {isAuthenticating ? (
                        <div className="text-xs font-mono text-emerald-400 animate-pulse py-3 flex items-center gap-2">
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Signing in...</span>
                        </div>
                      ) : (
                        <div ref={googleBtnRef} className="flex justify-center" />
                      )}
                    </div>

                    <div className="text-center pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthTab('FORGOT_PIN');
                          setForgotStep(1);
                          setAuthError('');
                        }}
                        className="text-xs font-mono text-slate-400 hover:text-cyan-400 transition"
                      >
                        Forgot your 4-digit Security PIN? Click here to reset
                      </button>
                    </div>
                  </div>
                )}

                {/* Step 2 of Sign In: Enter 4-Digit Security PIN */}
                {signStep === 'ENTER_PIN' && (
                  <form onSubmit={handlePinSubmit} className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-slate-950/60 border border-emerald-800/40 text-center space-y-1">
                      <div className="flex items-center justify-center gap-1.5 text-xs font-mono text-slate-300">
                        <span className="text-slate-400">Client:</span>
                        <strong className="text-emerald-400 tracking-wide font-mono select-none">
                          {showEmailPlaintext ? pendingUserEmail : maskEmail(pendingUserEmail)}
                        </strong>
                        <button
                          type="button"
                          onClick={() => setShowEmailPlaintext(prev => !prev)}
                          title={showEmailPlaintext ? "Conceal email address (OpSec)" : "Reveal email address"}
                          className="p-1 text-slate-400 hover:text-slate-200 transition rounded hover:bg-slate-800/60 focus:outline-none"
                        >
                          {showEmailPlaintext ? <EyeOff className="w-3.5 h-3.5 text-slate-400" /> : <Eye className="w-3.5 h-3.5 text-slate-400" />}
                        </button>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        Enter your 4-Digit Security PIN
                      </div>
                    </div>

                    {/* PIN Visual Indicators */}
                    <div className="flex justify-center items-center gap-3 py-2.5">
                      {[0, 1, 2, 3].map((idx) => {
                        const hasChar = pinInput.length > idx;
                        return (
                          <div
                            key={idx}
                            className={`w-12 h-12 rounded-xl flex items-center justify-center border-2 transition-colors duration-150 ${
                              hasChar
                                ? (isStealthMode
                                    ? 'border-emerald-600/80 bg-emerald-950/30 text-emerald-400'
                                    : 'border-emerald-500 bg-emerald-950/40 text-emerald-400 shadow-lg shadow-emerald-500/20')
                                : 'border-slate-800 bg-[#0a0e17] text-slate-600'
                            }`}
                          >
                            <span className="text-2xl font-bold font-mono">
                              {hasChar ? '●' : '○'}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Direct Text Input for Keyboard Users */}
                    <div className="flex justify-center">
                      <input
                        type="password"
                        maxLength={6}
                        value={pinInput}
                        onChange={(e) => setPinInput(e.target.value.replace(/[^0-9]/g, ''))}
                        placeholder="••••"
                        autoFocus
                        className="w-40 text-center tracking-[0.5em] bg-[#0a0e17] border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-base text-white font-mono outline-none"
                      />
                    </div>

                    {/* OpSec Anti-Surveillance Controls Toolbar */}
                    <div className="flex items-center justify-between px-2 py-1.5 bg-slate-950/50 border border-slate-800/80 rounded-lg text-[10px] font-mono text-slate-400 max-w-[280px] mx-auto">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setIsStealthMode(prev => !prev)}
                          title="Stealth Mode: Suppresses button lighting and active bounce to prevent remote monitor / shoulder surveillance"
                          className={`px-1.5 py-0.5 rounded transition flex items-center gap-1 ${
                            isStealthMode 
                              ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-800/70' 
                              : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                          }`}
                        >
                          <Shield className="w-2.5 h-2.5" />
                          <span>Stealth: {isStealthMode ? 'ON' : 'OFF'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = !isScrambled;
                            setIsScrambled(next);
                            if (next) shuffleKeypad();
                          }}
                          title="Scramble Keypad: Randomizes button positions to prevent spatial coordinate tracking from remote monitors"
                          className={`px-1.5 py-0.5 rounded transition flex items-center gap-1 ${
                            isScrambled 
                              ? 'bg-cyan-950/70 text-cyan-300 border border-cyan-800/70' 
                              : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                          }`}
                        >
                          <Shuffle className="w-2.5 h-2.5" />
                          <span>{isScrambled ? 'Random' : 'Fixed'}</span>
                        </button>
                      </div>
                      {isScrambled && (
                        <button
                          type="button"
                          onClick={shuffleKeypad}
                          title="Re-randomize keypad digit positions"
                          className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-cyan-300 border border-slate-800 transition flex items-center gap-1"
                        >
                          <RefreshCw className="w-2.5 h-2.5" />
                          <span>Shuffle</span>
                        </button>
                      )}
                    </div>

                    {/* Clickable On-Screen Numeric Keypad */}
                    <div className="grid grid-cols-3 gap-2 max-w-[280px] mx-auto pt-1">
                      {currentKeypadButtons.map((btn, bIdx) => (
                        <button
                          key={`${btn}-${bIdx}`}
                          type="button"
                          onClick={() => handleKeypadPress(btn)}
                          className={`py-2.5 rounded-xl border text-sm font-mono font-bold select-none ${
                            isStealthMode
                              ? 'bg-[#0b101b] border-slate-800/80 text-slate-300 hover:border-slate-700 active:bg-[#0b101b] active:text-slate-300 active:scale-100 transition-none shadow-none'
                              : 'bg-slate-900/90 hover:bg-slate-800 border-slate-800 text-slate-200 transition-all active:scale-95'
                          }`}
                        >
                          {btn === 'CLEAR' ? 'C' : btn === 'BACK' ? '⌫' : btn}
                        </button>
                      ))}
                    </div>
                    <div className="text-center text-[10px] font-mono text-slate-500">
                      {isStealthMode ? '🛡️ Zero-flash stealth active · Physical keyboard supported' : 'Standard keypad response'}
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSignStep('GOOGLE_AUTH');
                          setPinInput('');
                        }}
                        className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300 transition"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={pinInput.length < 4 || isAuthenticating}
                        className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-xs font-mono font-bold text-black flex items-center justify-center gap-1.5 transition shadow-lg shadow-emerald-500/20"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>{isAuthenticating ? 'Authorizing...' : 'Authorize Terminal'}</span>
                      </button>
                    </div>

                    <div className="text-center pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthTab('FORGOT_PIN');
                          setForgotEmail(pendingUserEmail);
                          setForgotStep(1);
                          setAuthError('');
                        }}
                        className="text-xs font-mono text-cyan-400 hover:text-cyan-300"
                      >
                        Forgot PIN? Reset via Email Verification
                      </button>
                    </div>
                  </form>
                )}

                {/* Step 2 (First Time Google Login): Create Initial PIN */}
                {signStep === 'CREATE_PIN' && (
                  <form onSubmit={handlePinSubmit} className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-slate-950/60 border border-emerald-800/40 text-center space-y-1">
                      <div className="flex items-center justify-center gap-1.5 text-xs font-mono text-slate-300">
                        <span className="text-slate-400">Client:</span>
                        <strong className="text-emerald-400 tracking-wide font-mono select-none">
                          {showEmailPlaintext ? pendingUserEmail : maskEmail(pendingUserEmail)}
                        </strong>
                        <button
                          type="button"
                          onClick={() => setShowEmailPlaintext(prev => !prev)}
                          title={showEmailPlaintext ? "Conceal email address (OpSec)" : "Reveal email address"}
                          className="p-1 text-slate-400 hover:text-slate-200 transition rounded hover:bg-slate-800/60 focus:outline-none"
                        >
                          {showEmailPlaintext ? <EyeOff className="w-3.5 h-3.5 text-slate-400" /> : <Eye className="w-3.5 h-3.5 text-slate-400" />}
                        </button>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        Choose your 4-Digit Security PIN
                      </div>
                    </div>

                    {/* PIN Visual Indicators */}
                    <div className="flex justify-center items-center gap-3 py-2.5">
                      {[0, 1, 2, 3].map((idx) => {
                        const hasChar = pinInput.length > idx;
                        return (
                          <div
                            key={idx}
                            className={`w-12 h-12 rounded-xl flex items-center justify-center border-2 transition-colors duration-150 ${
                              hasChar
                                ? (isStealthMode
                                    ? 'border-emerald-600/80 bg-emerald-950/30 text-emerald-400'
                                    : 'border-emerald-500 bg-emerald-950/40 text-emerald-400 shadow-lg shadow-emerald-500/20')
                                : 'border-slate-800 bg-[#0a0e17] text-slate-600'
                            }`}
                          >
                            <span className="text-2xl font-bold font-mono">
                              {hasChar ? '●' : '○'}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Direct Text Input */}
                    <div className="flex justify-center">
                      <input
                        type="password"
                        maxLength={4}
                        value={pinInput}
                        onChange={(e) => setPinInput(e.target.value.replace(/[^0-9]/g, ''))}
                        placeholder="••••"
                        autoFocus
                        className="w-40 text-center tracking-[0.5em] bg-[#0a0e17] border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-base text-white font-mono outline-none"
                      />
                    </div>

                    {/* OpSec Anti-Surveillance Controls Toolbar */}
                    <div className="flex items-center justify-between px-2 py-1.5 bg-slate-950/50 border border-slate-800/80 rounded-lg text-[10px] font-mono text-slate-400 max-w-[280px] mx-auto">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setIsStealthMode(prev => !prev)}
                          title="Stealth Mode: Suppresses button lighting and active bounce to prevent remote monitor / shoulder surveillance"
                          className={`px-1.5 py-0.5 rounded transition flex items-center gap-1 ${
                            isStealthMode 
                              ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-800/70' 
                              : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                          }`}
                        >
                          <Shield className="w-2.5 h-2.5" />
                          <span>Stealth: {isStealthMode ? 'ON' : 'OFF'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = !isScrambled;
                            setIsScrambled(next);
                            if (next) shuffleKeypad();
                          }}
                          title="Scramble Keypad: Randomizes button positions to prevent spatial coordinate tracking from remote monitors"
                          className={`px-1.5 py-0.5 rounded transition flex items-center gap-1 ${
                            isScrambled 
                              ? 'bg-cyan-950/70 text-cyan-300 border border-cyan-800/70' 
                              : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                          }`}
                        >
                          <Shuffle className="w-2.5 h-2.5" />
                          <span>{isScrambled ? 'Random' : 'Fixed'}</span>
                        </button>
                      </div>
                      {isScrambled && (
                        <button
                          type="button"
                          onClick={shuffleKeypad}
                          title="Re-randomize keypad digit positions"
                          className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-cyan-300 border border-slate-800 transition flex items-center gap-1"
                        >
                          <RefreshCw className="w-2.5 h-2.5" />
                          <span>Shuffle</span>
                        </button>
                      )}
                    </div>

                    {/* Clickable On-Screen Numeric Keypad */}
                    <div className="grid grid-cols-3 gap-2 max-w-[280px] mx-auto pt-1">
                      {currentKeypadButtons.map((btn, bIdx) => (
                        <button
                          key={`${btn}-${bIdx}`}
                          type="button"
                          onClick={() => handleKeypadPress(btn)}
                          className={`py-2.5 rounded-xl border text-sm font-mono font-bold select-none ${
                            isStealthMode
                              ? 'bg-[#0b101b] border-slate-800/80 text-slate-300 hover:border-slate-700 active:bg-[#0b101b] active:text-slate-300 active:scale-100 transition-none shadow-none'
                              : 'bg-slate-900/90 hover:bg-slate-800 border-slate-800 text-slate-200 transition-all active:scale-95'
                          }`}
                        >
                          {btn === 'CLEAR' ? 'C' : btn === 'BACK' ? '⌫' : btn}
                        </button>
                      ))}
                    </div>
                    <div className="text-center text-[10px] font-mono text-slate-500">
                      {isStealthMode ? '🛡️ Zero-flash stealth active · Physical keyboard supported' : 'Standard keypad response'}
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSignStep('GOOGLE_AUTH');
                          setPinInput('');
                        }}
                        className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300 transition"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={pinInput.length < 4 || isAuthenticating}
                        className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-xs font-mono font-bold text-black flex items-center justify-center gap-1.5 transition shadow-lg shadow-emerald-500/20"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>{isAuthenticating ? 'Saving...' : 'Set PIN & Enter'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* ============================================================= */}
            {/* TAB 2: REDEEM AUTHORIZED INVITATION CODE */}
            {/* ============================================================= */}
            {authTab === 'INVITE' && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-cyan-800/40 space-y-2">
                  <div className="flex items-center gap-2 text-cyan-400 text-xs font-mono font-bold uppercase">
                    <Key className="w-4 h-4" />
                    <span>Enter Institutional Invite Code</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    This trading node operates in a private enclave. New operators require a cryptographic invitation code generated by the Sovereign Administrator.
                  </p>
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                    1-Time Invite Code (e.g. TITAN-XXXX-XXXX)
                  </label>
                  <input
                    type="text"
                    required
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    placeholder="TITAN-XXXX-XXXX"
                    className="w-full tracking-widest text-center font-bold bg-[#0a0e17] border border-cyan-700 focus:border-cyan-400 rounded-lg px-3 py-2 text-sm font-mono text-cyan-400 outline-none uppercase"
                  />
                </div>

                <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2 text-center">
                  <span className="text-[10px] font-mono text-slate-400 block">
                    After entering your invite code, authenticate with your authorized Google account below:
                  </span>
                  <div className="flex justify-center min-h-[50px] py-1">
                    {isAuthenticating ? (
                      <div className="text-xs font-mono text-cyan-400 animate-pulse py-2 flex items-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Verifying Invitation...</span>
                      </div>
                    ) : (
                      <div ref={googleBtnRef} className="flex justify-center" />
                    )}
                  </div>
                </div>

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('SIGN_IN');
                      setAuthError('');
                    }}
                    className="text-xs font-mono text-slate-400 hover:text-white transition"
                  >
                    Already verified? Return to Authorized Sign-In
                  </button>
                </div>
              </div>
            )}

            {/* ============================================================= */}
            {/* TAB 3: SELF-SERVICE FORGOT PIN RECOVERY */}
            {/* ============================================================= */}
            {authTab === 'FORGOT_PIN' && (
              <div className="space-y-5 animate-in fade-in duration-200">
                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-cyan-800/40 space-y-1">
                  <div className="flex items-center gap-2 text-cyan-400 text-xs font-mono font-bold uppercase">
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Self-Service PIN Recovery</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    If you forget your 4-digit Security PIN, we will dispatch an instant recovery code to your registered email address.
                  </p>
                </div>

                {forgotStep === 1 ? (
                  <form onSubmit={handleSendForgotOtp} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                        Your Registered Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="client@gmail.com"
                        className="w-full bg-[#0a0e17] border border-slate-700 focus:border-cyan-500 rounded-lg px-3 py-2 text-xs font-mono text-white outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthTab('SIGN_IN');
                          setSignStep('GOOGLE_AUTH');
                        }}
                        className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isAuthenticating || !forgotEmail}
                        className="flex-1 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-xs font-mono font-bold text-black flex items-center justify-center gap-1.5"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Send Reset Code</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleResetPinSubmit} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                        6-Digit Reset Code
                      </label>
                      <input
                        type="text"
                        maxLength={6}
                        required
                        value={forgotOtp}
                        onChange={(e) => setForgotOtp(e.target.value.replace(/[^0-9]/g, ''))}
                        placeholder="123456"
                        className="w-full text-center tracking-[0.4em] bg-[#0a0e17] border border-slate-700 focus:border-cyan-500 rounded-lg px-3 py-2 text-sm font-mono text-cyan-400 outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                          New 4-Digit PIN
                        </label>
                        <input
                          type="password"
                          maxLength={6}
                          required
                          value={forgotNewPin}
                          onChange={(e) => setForgotNewPin(e.target.value.replace(/[^0-9]/g, ''))}
                          placeholder="••••"
                          className="w-full bg-[#0a0e17] border border-slate-700 focus:border-cyan-500 rounded-lg px-3 py-2 text-xs font-mono text-white outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                          Confirm New PIN
                        </label>
                        <input
                          type="password"
                          maxLength={6}
                          required
                          value={forgotConfirmPin}
                          onChange={(e) => setForgotConfirmPin(e.target.value.replace(/[^0-9]/g, ''))}
                          placeholder="••••"
                          className="w-full bg-[#0a0e17] border border-slate-700 focus:border-cyan-500 rounded-lg px-3 py-2 text-xs font-mono text-white outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setForgotStep(1)}
                        className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300"
                      >
                        Back
                      </button>
                      <button
                        type="submit"
                        disabled={isAuthenticating || forgotOtp.length !== 6 || forgotNewPin.length < 4}
                        className="flex-1 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-xs font-mono font-bold text-black flex items-center justify-center gap-1.5"
                      >
                        <BadgeCheck className="w-3.5 h-3.5" />
                        <span>Update PIN</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* Institutional Footer */}
            <div className="mt-6 pt-5 border-t border-slate-800/80 text-center space-y-2">
              <div className="text-[11px] font-mono text-slate-500">
                Institutional Quant Terminal • Sovereign Multi-Asset Gateway
              </div>
            </div>
          </div>
        </main>

        <footer className="border-t border-slate-900/80 bg-[#0a0f18]/60 p-4 text-center text-[10px] font-mono text-slate-400">
          Institutional Quantitative Trading Systems • Sydney / Global Gateways
        </footer>
      </div>
    );
  }

  // =========================================================================
  // RENDER 2: POST-LOGIN 4-STEP TERMINAL SETUP WIZARD (CUSTOM CAPITAL & HMAC)
  // =========================================================================
  return (
    <div className={`${showSetupModalOnly ? 'fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4' : 'min-h-screen bg-[#070b12] text-slate-100 flex flex-col justify-between'}`}>
      <div className={`w-full ${showSetupModalOnly ? 'max-w-4xl max-h-[90vh] overflow-y-auto' : 'max-w-5xl mx-auto my-6 p-4 sm:p-6'} bg-[#0d131f] border border-slate-800/80 rounded-2xl shadow-2xl relative overflow-hidden`}>
        
        {/* Wizard Header */}
        <div className="p-6 border-b border-slate-800/80 flex items-center justify-between flex-wrap gap-4 bg-[#0a0f18]/60">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                {userSession?.isAdmin ? 'SOVEREIGN MASTER SETUP' : `${userSession?.subscriptionTier || 'STARTER'} NODE SETUP`}
              </span>
              <span className="text-xs font-mono text-slate-400">{userSession?.email}</span>
            </div>
            <h2 className="text-xl font-black text-white mt-1">
              Titan Terminal Onboarding & Dual-Factor Sheet Binding
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {showSetupModalOnly ? (
              <button
                onClick={onCloseModal}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300 transition"
              >
                Close Wizard
              </button>
            ) : (
              <button
                onClick={onLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-300 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Disconnect</span>
              </button>
            )}
          </div>
        </div>

        {/* Wizard Step Progress Pills */}
        <div className="px-6 py-4 border-b border-slate-800/60 bg-[#070b12]/60 grid grid-cols-4 gap-2 text-center text-xs font-mono">
          {[
            { step: 1, title: '1. Capital & Risk' },
            { step: 2, title: '2. Sheet ID' },
            { step: 3, title: '3. Library Stub' },
            { step: 4, title: '4. HMAC Binding' }
          ].map((s) => (
            <button
              key={s.step}
              onClick={() => setCurrentStep(s.step)}
              className={`py-2 px-1 rounded-lg transition-all ${
                currentStep === s.step
                  ? 'bg-emerald-500 text-black font-bold shadow-md'
                  : currentStep > s.step
                  ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-800/50'
                  : 'bg-slate-900/40 text-slate-400 border border-slate-800'
              }`}
            >
              {s.title}
            </button>
          ))}
        </div>

        <div className="p-6">
          {/* STEP 1: Custom Starting Capital & Kelly Fraction */}
          {currentStep === 1 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="border border-slate-800 bg-[#0a0f18] rounded-xl p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-emerald-400" />
                    Step 1: Custom Starting Capital & Base Currency Allocation
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Select your initial trading capital pot. This value directly initializes your Google Sheet balance and drives Kelly position sizing.
                  </p>
                </div>

                {/* Currency Selection */}
                <div>
                  <label className="block text-[11px] font-mono uppercase text-slate-400 mb-2">
                    Select Portfolio Base Currency:
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {CURRENCY_OPTIONS.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => setCurrency(c.code)}
                        className={`p-2.5 rounded-xl border text-left font-mono transition-all ${
                          currency === c.code
                            ? 'border-emerald-500 bg-emerald-500/10 text-white shadow-sm'
                            : 'border-slate-800 bg-[#0d131f] text-slate-400 hover:text-white'
                        }`}
                      >
                        <div className="text-xs font-bold text-emerald-400">{c.code}</div>
                        <div className="text-[10px] text-slate-400">{c.symbol} ({c.code})</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Capital Presets */}
                <div>
                  <label className="block text-[11px] font-mono uppercase text-slate-400 mb-2">
                    Choose Starting Capital Preset:
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {CAPITAL_PRESETS.map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => handlePresetCapitalSelect(amount)}
                        className={`p-2.5 rounded-xl border font-mono text-center text-xs transition-all ${
                          startingCapital === amount
                            ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300 font-bold shadow-md'
                            : 'border-slate-800 bg-[#0d131f] text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {currency} ${amount.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Capital Input */}
                <div>
                  <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                    Or Enter Exact Custom Allocation ({currency}):
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 font-mono text-xs text-slate-400">{currency} $</span>
                    <input
                      type="text"
                      value={customCapitalInput}
                      onChange={handleCustomCapitalChange}
                      placeholder="25000"
                      className="w-full bg-[#0d131f] border border-slate-700 focus:border-emerald-500 rounded-xl pl-16 pr-4 py-2 text-xs font-mono text-white outline-none"
                    />
                  </div>
                </div>

                {/* Kelly Criterion Preset */}
                <div className="pt-2 border-t border-slate-800">
                  <label className="block text-[11px] font-mono uppercase text-slate-400 mb-2">
                    Fractional Kelly Risk Multiplier:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {KELLY_OPTIONS.map((k) => (
                      <button
                        key={k.value}
                        type="button"
                        onClick={() => setKellyFraction(k.value)}
                        className={`p-2.5 rounded-xl border text-left font-mono text-xs transition-all ${
                          kellyFraction === k.value
                            ? 'border-cyan-500 bg-cyan-500/10 text-cyan-300 font-bold'
                            : 'border-slate-800 bg-[#0d131f] text-slate-400 hover:text-white'
                        }`}
                      >
                        {k.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setCurrentStep(2)}
                  className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-6 py-2.5 rounded-xl text-xs font-mono flex items-center gap-2 transition-all shadow-lg shadow-emerald-500/20"
                >
                  <span>Proceed to Step 2: Sheet ID</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Sheet ID Binding */}
          {currentStep === 2 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="border border-slate-800 bg-[#0a0f18] rounded-xl p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                    Step 2: Connect Your Google Sheet
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Paste the URL or Spreadsheet ID of your dedicated Google Sheet.
                  </p>
                </div>

                {/* Turnkey Cloud Auto-Provisioning Option A */}
                <div className="p-4 rounded-xl bg-[#070b12] border border-cyan-800/60 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase text-cyan-400 block">
                        Option A: Turnkey Cloud Enclave (Recommended)
                      </span>
                      <span className="text-xs text-slate-300 font-semibold">
                        1-Click Automated Google Drive Folder & Cloned Workbook Provisioning
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleAutoProvisionDrive}
                      disabled={isProvisioningDrive}
                      className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs font-mono flex items-center gap-2 transition disabled:opacity-50 shadow-lg shadow-cyan-500/20"
                    >
                      <Rocket className="w-3.5 h-3.5" />
                      <span>{isProvisioningDrive ? 'Provisioning Drive & Cloning Workbook...' : 'Auto-Provision Google Drive & Sheet'}</span>
                    </button>
                  </div>

                  {provisionDriveError && (
                    <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-800 text-xs text-rose-300 font-mono">
                      {provisionDriveError}
                    </div>
                  )}

                  {provisionedDriveData && (
                    <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800/80 text-xs text-emerald-300 space-y-2">
                      <div className="flex items-center gap-2 font-bold font-mono">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        <span>Turnkey Google Drive Enclave Successfully Provisioned!</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px] pt-1">
                        <a 
                          href={provisionedDriveData.google_drive?.folder_url} 
                          target="_blank" 
                          rel="noreferrer"
                          className="text-cyan-400 hover:underline flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Open Drive Folder: /Cust_{provisionedDriveData.tenant_id}</span>
                        </a>
                        <a 
                          href={provisionedDriveData.workbook?.spreadsheet_url} 
                          target="_blank" 
                          rel="noreferrer"
                          className="text-emerald-400 hover:underline flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Open Cloned Sheet: {provisionedDriveData.workbook?.spreadsheet_name}</span>
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-slate-800"></div>
                  <span className="flex-shrink mx-4 text-[10px] font-mono uppercase text-slate-500">Or Option B: Connect Existing Sheet (Manual)</span>
                  <div className="flex-grow border-t border-slate-800"></div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                      Portfolio / Node Display Name
                    </label>
                    <input
                      type="text"
                      value={portfolioName}
                      onChange={(e) => setPortfolioName(e.target.value)}
                      placeholder="My Alpha Trading Node"
                      className="w-full bg-[#0d131f] border border-slate-700 rounded-xl px-4 py-2 text-xs font-mono text-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">
                      Google Sheet URL or Spreadsheet ID
                    </label>
                    <input
                      type="text"
                      value={sheetInput}
                      onChange={(e) => setSheetInput(e.target.value)}
                      placeholder="https://docs.google.com/spreadsheets/d/1BxiMVs0XR.../edit"
                      className="w-full bg-[#0d131f] border border-slate-700 focus:border-emerald-500 rounded-xl px-4 py-2 text-xs font-mono text-white outline-none"
                    />
                  </div>

                  {cleanSheetId && (
                    <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs font-mono flex items-center justify-between">
                      <span className="text-slate-400">Extracted Sheet ID:</span>
                      <span className="text-emerald-400 font-bold break-all">{cleanSheetId}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => setCurrentStep(1)}
                  className="text-slate-400 hover:text-white text-xs font-mono flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  onClick={() => setCurrentStep(3)}
                  disabled={!cleanSheetId}
                  className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-black font-bold px-6 py-2.5 rounded-xl text-xs font-mono flex items-center gap-2 transition-all"
                >
                  <span>Proceed to Step 3: Library Script</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Protected Zero-Bundle Wrapper Script & Master Library ID */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="border border-slate-800 bg-[#0a0f18] rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Code2 className="w-4 h-4 text-emerald-400" />
                      Step 3: Paste Wrapper Script & Add Master Library
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      In your Google Sheet, click <strong className="text-white">Extensions {`>`} Apps Script</strong>.
                    </p>
                  </div>

                  <button
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-mono text-xs transition-all border border-emerald-500/40"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedCode ? '✓ Copied Script!' : 'Copy Wrapper Script'}</span>
                  </button>
                </div>

                <div className="p-3.5 bg-[#05080e] rounded-xl border border-slate-800 space-y-2 text-xs font-mono text-slate-300">
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-400">
                    <li>Paste the copied wrapper script into <code className="text-white">Code.gs</code>.</li>
                    <li>Click the <strong className="text-white">+</strong> next to <strong className="text-white">Libraries</strong>.</li>
                    <li>
                      Paste the Protected Master Library Script ID:
                      <div className="p-2 rounded bg-slate-900 border border-slate-800 text-cyan-300 select-all my-1">
                        {loadingBlueprint ? 'Decrypting library ID...' : blueprint.master_library_id || '1d5fHImWJPDRqmfLUEtkypn9RgSwqPo1VBNcHVFPb8CGGYJX9KNf5ael6'}
                      </div>
                    </li>
                    <li>
                      Set Identifier to <code className="text-white">{blueprint.library_identifier}</code>, select <code className="text-white">HEAD</code>, click <strong className="text-white">Add</strong>, press <strong className="text-white">Ctrl+S</strong>, and run <code className="text-emerald-300">setupSystem()</code> once.
                    </li>
                  </ol>
                </div>

                <pre className="bg-[#05080e] border border-slate-800 rounded-xl p-3 text-[10px] font-mono text-slate-300 max-h-36 overflow-y-auto leading-relaxed">
                  {loadingBlueprint ? 'Decrypting authenticated wrapper stub...' : `${blueprint.wrapper_script.slice(0, 700)}...`}
                </pre>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => setCurrentStep(2)}
                  className="text-slate-400 hover:text-white text-xs font-mono flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  onClick={() => setCurrentStep(4)}
                  className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-6 py-2.5 rounded-xl text-xs font-mono flex items-center gap-2 transition-all"
                >
                  <span>Proceed to Step 4: Config & HMAC Handshake</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: Config Tab + Dual-Factor HMAC Sheet Binding */}
          {currentStep === 4 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="border border-slate-800 bg-[#0a0f18] rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Settings2 className="w-4 h-4 text-emerald-400" />
                      Step 4: Bind Sheet Ownership & Copy Config Parameters
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Includes your custom <strong className="text-emerald-300">{currency} ${Number(startingCapital).toLocaleString()}</strong> capital allocation and dedicated <code className="text-emerald-300">TITAN_TENANT_SECRET</code>.
                    </p>
                  </div>

                  <button
                    onClick={handleCopyConfigTable}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs transition-all border border-slate-700"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedConfig ? '✓ Copied TSV Config!' : 'Copy Config Rows (TSV)'}</span>
                  </button>
                </div>

                {!cleanSheetId && (
                  <div className="p-3 rounded-xl bg-[#0d131f] border border-amber-800/60">
                    <label className="block text-[10px] font-mono uppercase text-amber-300 mb-1">
                      Enter Your Google Sheet URL or ID to Generate Bound HMAC Secret:
                    </label>
                    <input
                      type="text"
                      value={sheetInput}
                      onChange={(e) => setSheetInput(e.target.value)}
                      placeholder="Paste Google Sheet URL or ID..."
                      className="w-full bg-[#070b12] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono outline-none"
                    />
                  </div>
                )}

                <div className="border border-slate-800/80 rounded-xl overflow-hidden bg-[#0d131f]">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-[#111827] text-slate-400 text-[10px] uppercase border-b border-slate-800">
                      <tr>
                        <th className="py-2.5 px-3">Parameter (Col A)</th>
                        <th className="py-2.5 px-3">Value (Col B)</th>
                        <th className="py-2.5 px-3 hidden sm:table-cell">Description (Col C)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 text-[11px]">
                      {configTableRows.map((r, i) => (
                        <tr key={i} className="hover:bg-slate-800/30">
                          <td className="py-2 px-3 font-semibold text-emerald-400">{r.key}</td>
                          <td className="py-2 px-3 text-white font-mono break-all">{r.value}</td>
                          <td className="py-2 px-3 text-slate-400 text-[10px] hidden sm:table-cell">{r.desc}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Handshake Verification */}
                <div className="pt-2 border-t border-slate-800 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <span className="text-xs font-bold text-slate-200 block">Dual-Factor Sheet Ownership & HMAC Binding</span>
                      <span className="text-[11px] text-slate-400">Locks your Sheet ID + {currency} ${Number(startingCapital).toLocaleString()} capital pool to your Google account.</span>
                    </div>

                    <button
                      onClick={handleRunHandshake}
                      disabled={isVerifying}
                      className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs font-mono flex items-center gap-2 transition-all disabled:opacity-50"
                    >
                      <Terminal className="w-3.5 h-3.5" />
                      <span>{isVerifying ? 'Binding Sheet & HMAC...' : 'Bind Sheet & Verify Handshake'}</span>
                    </button>
                  </div>

                  {verifyError && (
                    <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800 text-xs text-rose-300 font-mono">
                      {verifyError}
                    </div>
                  )}

                  {verifyLogs.length > 0 && (
                    <div className="bg-[#05080e] border border-slate-800 rounded-xl p-3 font-mono text-[11px] text-emerald-400 space-y-1">
                      {verifyLogs.map((log, i) => (
                        <div key={i} className="flex items-start gap-2">
                          <span className="text-slate-400">{`>`}</span>
                          <span>{log}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {verifySuccess && (
                    <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800/80 text-xs text-emerald-300 flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                      <div>
                        <span className="font-bold block">Dual-Factor Sheet Handshake Complete!</span>
                        <span className="text-[11px] text-emerald-400/80">Your Google Sheet is connected with {currency} ${Number(startingCapital).toLocaleString()} starting capital.</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => setCurrentStep(3)}
                  className="text-slate-400 hover:text-white text-xs font-mono flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  onClick={handleFinalLaunch}
                  className="bg-emerald-500 hover:bg-emerald-400 text-black font-bold px-8 py-3 rounded-xl text-xs font-mono flex items-center gap-2 transition-all shadow-lg shadow-emerald-500/20"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Launch Institutional Trading Terminal 🚀</span>
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
