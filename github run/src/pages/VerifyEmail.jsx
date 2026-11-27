import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const { user } = useAuth();
  const [status, setStatus] = useState(token ? 'loading' : 'pending');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) return;
    api.get('/auth/verify-email', { params: { token } })
      .then(res => {
        setStatus(res.data.success ? 'verified' : 'error');
        setMessage(res.data.message || '');
      })
      .catch(() => {
        setStatus('error');
        setMessage('This verification link is invalid or has expired.');
      });
  }, [token]);

  const verified = status === 'verified';
  const demoVerifyToken = sessionStorage.getItem('bunique_demo_verify_token');
  const demoVerifyLink = demoVerifyToken ? `/#/verify-email?token=${encodeURIComponent(demoVerifyToken)}` : '';

  return (
    <section className="auth-page">
      <div className="container">
        <div className="auth-card text-center">
          <div className="auth-brand">
            <div className="brand-icon"><i className={`bi ${verified ? 'bi-check-circle' : 'bi-envelope-check'}`}></i></div>
            <h3>{verified ? 'Email Verified' : status === 'loading' ? 'Verifying...' : 'Verify Your Email'}</h3>
            <small>{verified ? 'Your account is now active.' : `Demo verification for ${user?.email || 'your email'} stays in this browser.`}</small>
          </div>
          {status === 'error' && <div className="alert alert-danger">{message}</div>}
          <p className="text-muted">
            {verified
              ? 'Thank you for verifying your email address in this demo. You can now enjoy all features of your account.'
              : 'No email was sent. Use the demo verification link below to simulate clicking the message.'}
          </p>
          {!verified && demoVerifyLink && (
            <a className="btn btn-outline-gold mb-3" href={demoVerifyLink}>Open demo verification link</a>
          )}
          <Link to="/" className="btn btn-gold mb-3">Go to Homepage</Link>
          {!verified && <div className="auth-alt"><Link to="/profile">Go to my profile</Link></div>}
        </div>
      </div>
    </section>
  );
};

export default VerifyEmail;
