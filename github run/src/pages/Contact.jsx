import React, { useEffect, useRef, useState } from 'react';
import api from '../services/api';
import PageBanner from '../components/PageBanner';
import { useAuth } from '../context/AuthContext';
import { CONTACT_EMAIL as CONTACT_RECIPIENT } from '../services/mockData';

const EMPTY_FORM = { name: '', email: '', subject: '', message: '' };
const FIELD_ORDER = ['name', 'email', 'subject', 'message'];

const Contact = () => {
  const { user } = useAuth();
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [sending, setSending] = useState(false);
  const [siteEmail, setSiteEmail] = useState(CONTACT_RECIPIENT);

  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const subjectRef = useRef(null);
  const messageRef = useRef(null);
  const refs = { name: nameRef, email: emailRef, subject: subjectRef, message: messageRef };

  useEffect(() => {
    api.get('/settings')
      .then((res) => {
        if (res.data && res.data.site_email) setSiteEmail(res.data.site_email);
      })
      .catch(() => {});
  }, []);

  // Signed-in customers send from their own account address, so prefill and
  // lock the email field. The backend enforces the same rule.
  useEffect(() => {
    if (!user) return;
    setForm((current) => ({
      ...current,
      name: current.name || user.name || '',
      email: user.email || '',
    }));
  }, [user]);

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) {
      next.name = 'Please enter your name (at least 2 characters).';
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (form.subject.trim().length < 3) {
      next.subject = 'Please enter a subject (at least 3 characters).';
    }
    if (form.message.trim().length < 10) {
      next.message = 'Please enter a message (at least 10 characters).';
    }
    return next;
  };

  const buildMailto = (data) => {
    const body = `Name: ${data.name}\nEmail: ${data.email}\nSubject: ${data.subject}\n\n${data.message}`;
    return `mailto:${CONTACT_RECIPIENT}?subject=${encodeURIComponent('Contact Form Message')}&body=${encodeURIComponent(body)}`;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sending) return;

    const nextErrors = validate();
    setErrors(nextErrors);

    const firstInvalid = FIELD_ORDER.find((field) => nextErrors[field]);
    if (firstInvalid) {
      setStatus({ type: 'danger', text: 'Please correct the highlighted fields and try again.' });
      refs[firstInvalid].current?.focus();
      return;
    }

    const payload = {
      name: form.name.trim(),
      email: (user?.email || form.email).trim(),
      subject: form.subject.trim(),
      message: form.message.trim(),
    };
    const fallback = buildMailto(payload);

    setSending(true);
    setStatus(null);
    try {
      const res = await api.post('/contact', payload);
      const data = res.data || {};

      if (data.success) {
        setForm(user
          ? { ...EMPTY_FORM, name: user.name || '', email: user.email || '' }
          : EMPTY_FORM);
        setStatus({
          type: data.delivered ? 'success' : 'info',
          text: data.message,
          mailto: data.delivered ? '' : fallback,
        });
      } else {
        const serverErrors = data.field ? { [data.field]: data.message } : {};
        setErrors(serverErrors);
        if (data.field && refs[data.field]?.current) refs[data.field].current.focus();
        setStatus({
          type: 'danger',
          text: data.message || 'We could not send your message.',
          mailto: fallback,
        });
      }
    } catch (err) {
      setStatus({
        type: 'danger',
        text: 'We could not save your message in this browser. Please try again, or use the email link below.',
        mailto: fallback,
      });
    } finally {
      setSending(false);
    }
  };

  const fieldClass = (field) => `form-control${errors[field] ? ' is-invalid' : ''}`;

  return (
    <>
      <PageBanner title="Contact Us" items={[{ label: 'Home', to: '/' }, { label: 'Contact Us' }]} />
      <section className="section">
        <div className="container">
          <div className="row g-5">
            <div className="col-lg-7">
              <div className="profile-card">
                <h4 className="mb-4">Send us a Message</h4>
                {status && (
                  <div className={`alert alert-${status.type}`} role="alert">
                    {status.text}
                    {status.mailto && (
                      <>
                        {' '}
                        <a className="alert-link" href={status.mailto}>Open a pre-filled email instead</a>.
                      </>
                    )}
                  </div>
                )}
                <form onSubmit={submit} noValidate>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="contact-name">Full Name <span className="text-danger">*</span></label>
                      <input
                        id="contact-name"
                        ref={nameRef}
                        className={fieldClass('name')}
                        value={form.name}
                        onChange={(e) => update('name', e.target.value)}
                        aria-invalid={!!errors.name}
                        aria-describedby={errors.name ? 'contact-name-error' : undefined}
                      />
                      {errors.name && <div id="contact-name-error" className="invalid-feedback">{errors.name}</div>}
                    </div>
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="contact-email">
                        Email Address <span className="text-danger">*</span>
                      </label>
                      <input
                        id="contact-email"
                        ref={emailRef}
                        type="email"
                        className={fieldClass('email')}
                        value={form.email}
                        onChange={(e) => update('email', e.target.value)}
                        readOnly={!!user?.email}
                        aria-invalid={!!errors.email}
                        aria-describedby={
                          errors.email
                            ? 'contact-email-error'
                            : (user?.email ? 'contact-email-help' : undefined)
                        }
                      />
                      {errors.email && <div id="contact-email-error" className="invalid-feedback">{errors.email}</div>}
                      {user?.email && !errors.email && (
                        <div id="contact-email-help" className="form-text">
                          Sending as <strong>{user.email}</strong> (your account email).
                        </div>
                      )}
                    </div>
                    <div className="col-12">
                      <label className="form-label" htmlFor="contact-subject">Subject <span className="text-danger">*</span></label>
                      <input
                        id="contact-subject"
                        ref={subjectRef}
                        className={fieldClass('subject')}
                        value={form.subject}
                        onChange={(e) => update('subject', e.target.value)}
                        aria-invalid={!!errors.subject}
                        aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
                      />
                      {errors.subject && <div id="contact-subject-error" className="invalid-feedback">{errors.subject}</div>}
                    </div>
                    <div className="col-12">
                      <label className="form-label" htmlFor="contact-message">Message <span className="text-danger">*</span></label>
                      <textarea
                        id="contact-message"
                        ref={messageRef}
                        className={fieldClass('message')}
                        rows="6"
                        value={form.message}
                        onChange={(e) => update('message', e.target.value)}
                        aria-invalid={!!errors.message}
                        aria-describedby={errors.message ? 'contact-message-error' : undefined}
                      ></textarea>
                      {errors.message && <div id="contact-message-error" className="invalid-feedback">{errors.message}</div>}
                    </div>
                    <div className="col-12">
                      <button className="btn-gold" type="submit" disabled={sending}>
                        {sending ? 'Sending…' : 'Send Message'}
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
            <div className="col-lg-5">
              <div className="profile-card mb-4">
                <h5 className="mb-3">Get in Touch</h5>
                <p className="text-muted mb-4">We'd love to hear from you. Our team will get back to you as soon as possible.</p>
                <div className="d-flex gap-3 mb-3"><div className="brand-icon" style={{width:'48px',height:'48px',fontSize:'20px'}}><i className="bi bi-geo-alt"></i></div><div><h6 className="mb-1">Address</h6><small className="text-muted">B.unique, Handmade Jewellery Studio<br />India</small></div></div>
                <div className="d-flex gap-3 mb-3"><div className="brand-icon" style={{width:'48px',height:'48px',fontSize:'20px'}}><i className="bi bi-envelope"></i></div><div><h6 className="mb-1">Email</h6><small className="text-muted">{siteEmail}</small></div></div>
                <div className="d-flex gap-3"><div className="brand-icon" style={{width:'48px',height:'48px',fontSize:'20px'}}><i className="bi bi-telephone"></i></div><div><h6 className="mb-1">Phone</h6><small className="text-muted"><a href="tel:+918807883114" className="text-decoration-none text-muted">+91 8807883114</a></small></div></div>
              </div>
              <div className="profile-card">
                <h6 className="mb-2">Business Hours</h6>
                <ul className="list-unstyled mb-0 text-muted small"><li className="mb-1">Monday - Saturday: 10:00 AM - 6:00 PM</li><li>Sunday: Closed</li></ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Contact;
