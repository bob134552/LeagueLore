import { useState } from 'react';
import emailjs from '@emailjs/browser';
import heimer from './assets/email.jpg';

// EmailJS public key: safe to ship, it only allows sending via the "leaguelore" template.
const EMAILJS_PUBLIC_KEY = 'user_f8CwBmyJmtHsNlSmabfrz';

export default function Contact() {
  const [status, setStatus] = useState('idle');

  async function onSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus('sending');
    try {
      await emailjs.send(
        'gmail',
        'leaguelore',
        {
          from_name: form.name.value,
          from_email: form.email.value,
          idea_suggestions: form.idea.value,
        },
        { publicKey: EMAILJS_PUBLIC_KEY },
      );
      form.reset();
      setStatus('sent');
    } catch {
      setStatus('error');
    }
  }

  return (
    <section className="container contact">
      <div className="contact-intro">
        <h1>Got an idea?</h1>
        <p className="lead">Let us know what you’d like to see on League Lore.</p>
        <img src={heimer} alt="" width="640" height="360" />
      </div>
      <form onSubmit={onSubmit}>
        <label>
          Name
          <input name="name" autoComplete="name" required />
        </label>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Your idea
          <textarea name="idea" rows="5" required />
        </label>
        <button type="submit" className="btn" disabled={status === 'sending'} aria-busy={status === 'sending'}>
          {status === 'sending' ? 'Sending…' : 'Send your idea'}
        </button>
        <p role="status" className="form-status">
          {status === 'sent' && <span>Thanks! Your idea has been sent.</span>}
          {status === 'error' && <span>Sorry, that did not send. Please try again later.</span>}
        </p>
      </form>
    </section>
  );
}
