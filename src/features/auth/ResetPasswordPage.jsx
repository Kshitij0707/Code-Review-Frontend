import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BracketsCurly, CheckCircle, WarningCircle as CircleAlert, Eye, EyeSlash, LockKey } from '@phosphor-icons/react';
import { api } from '../../api';
import { Field } from '../../components/WorkspaceComponents';
import './reset-password.css';

function getResetError(error) {
  const message = error?.message || '';
  if (
    error?.status === 404 ||
    error?.status === 410 ||
    /invalid|expired|already.{0,12}used|used.*token|token.*used/i.test(message)
  ) {
    return 'This reset link is invalid, expired, or has already been used. Please request a new password reset email.';
  }
  if ((error?.status === 400 || error?.status === 401) && /^(bad request|unauthorized|request failed \(\d+\))$/i.test(message.trim())) {
    return 'This reset link is invalid, expired, or has already been used. Please request a new password reset email.';
  }
  return message || 'Unable to reset your password right now. Please try again.';
}

export default function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const token = new URLSearchParams(location.search).get('token');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [complete, setComplete] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!token) return;
    if (newPassword !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      await api.resetPassword({ token, newPassword });
      setComplete(true);
    } catch (requestError) {
      setError(getResetError(requestError));
    } finally {
      setBusy(false);
    }
  };

  return <div className="auth-layout reset-password-layout">
    <section className="auth-form-side">
      <div className="auth-form-wrap reset-password-wrap">
        <div className="reset-brand"><div className="brand-mark"><BracketsCurly size={20}/></div>reviewdesk</div>
        <div className="form-eyebrow">ACCOUNT SECURITY</div>
        {complete ? <>
          <div className="reset-result-icon"><CheckCircle size={25}/></div>
          <h2>Password reset complete</h2>
          <p className="form-sub">Your password has been updated. You can now sign in with your new password.</p>
          <button className="primary-button auth-submit" onClick={()=>navigate('/',{replace:true})}>Return to sign in <ArrowRight size={17}/></button>
        </> : !token ? <>
          <h2>Reset link unavailable</h2>
          <div className="form-error reset-message"><CircleAlert size={16}/>This password reset link is missing its token. Request a new reset email to continue.</div>
          <button className="primary-button auth-submit" onClick={()=>navigate('/',{replace:true})}>Return to sign in <ArrowRight size={17}/></button>
        </> : <>
          <h2>Set a new password</h2>
          <p className="form-sub">Choose a new password for your Reviewdesk account.</p>
          <form onSubmit={submit} className="auth-form">
            <Field label="New password">
              <div className="password-input-wrap">
                <input type={showNewPassword?'text':'password'} value={newPassword} onChange={event=>setNewPassword(event.target.value)} placeholder="At least 8 characters" required minLength={8} maxLength={72} autoComplete="new-password"/>
                <button className="password-toggle" type="button" onClick={()=>setShowNewPassword(value=>!value)} aria-label={showNewPassword?'Hide new password':'Show new password'}>{showNewPassword?<EyeSlash size={17}/>:<Eye size={17}/>}</button>
              </div>
            </Field>
            <Field label="Confirm password">
              <div className="password-input-wrap">
                <input type={showConfirmPassword?'text':'password'} value={confirmPassword} onChange={event=>setConfirmPassword(event.target.value)} placeholder="Enter your new password again" required minLength={8} maxLength={72} autoComplete="new-password"/>
                <button className="password-toggle" type="button" onClick={()=>setShowConfirmPassword(value=>!value)} aria-label={showConfirmPassword?'Hide confirm password':'Show confirm password'}>{showConfirmPassword?<EyeSlash size={17}/>:<Eye size={17}/>}</button>
              </div>
            </Field>
            {error&&<div className="form-error"><CircleAlert size={16}/>{error}</div>}
            <button className="primary-button auth-submit" disabled={busy}>{busy?'Updating password...':'Reset password'} <ArrowRight size={17}/></button>
          </form>
        </>}
        <div className="auth-security"><LockKey size={15}/> Secured with token-based authentication</div>
      </div>
    </section>
  </div>;
}
