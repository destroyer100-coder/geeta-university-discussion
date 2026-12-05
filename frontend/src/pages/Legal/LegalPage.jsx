import React from 'react';
import { Link } from 'react-router-dom';

export const LegalPage = ({ mode = 'privacy' }) => {
  const isTerms = mode === 'terms';

  return (
    <div style={{ minHeight: '100vh', background: '#f8faf9', padding: '40px 16px' }}>
      <div
        className="card"
        style={{ maxWidth: '760px', margin: '0 auto', padding: '32px', lineHeight: 1.7 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
          <img
            src="/geeta-logo.png"
            alt="Geeta University Crest"
            style={{ width: '38px', height: '42px', objectFit: 'contain' }}
          />
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
              {isTerms ? 'Terms of Service' : 'Privacy Policy'}
            </h1>
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#475569' }}>
              Geeta University Discussion Forum
            </p>
          </div>
        </div>

        {isTerms ? (
          <>
            <p>
              Geeta University Discussion Forum is an academic community platform for Geeta
              University students and faculty.
            </p>
            <h3>1. Eligibility &amp; Accounts</h3>
            <p>
              Google Sign-In is restricted to official <strong>@geetauniversity.edu.in</strong>{' '}
              university accounts. Users must follow community guidelines and university academic
              integrity policies.
            </p>
            <h3>2. Content &amp; Conduct</h3>
            <p>
              Discussions, notes, and comments must remain respectful, constructive, and free from
              harassment, spam, or unauthorized copyrighted material.
            </p>
          </>
        ) : (
          <>
            <p>
              This Privacy Policy explains how Geeta University Discussion Forum collects and uses
              information when you sign in using Google or your university email.
            </p>
            <h3>1. Information We Collect</h3>
            <p>
              When you sign in with your <strong>@geetauniversity.edu.in</strong> Google account, we
              receive only your basic Google profile information: your name, verified university
              email address, and profile photo URL.
            </p>
            <h3>2. How We Use Information</h3>
            <p>
              Your name, university email, and profile picture are used solely to create and
              authenticate your campus forum account and display your profile alongside discussions,
              notes, and community posts. We do not sell or share your personal data with third
              parties.
            </p>
            <h3>3. Account &amp; Data Removal</h3>
            <p>
              You can edit your profile details or permanently anonymize/delete your account at any
              time from <strong>Settings -&gt; Account Settings</strong>.
            </p>
          </>
        )}

        <div style={{ marginTop: '24px', display: 'flex', gap: '16px', fontSize: '0.9rem' }}>
          <Link to="/login" style={{ color: '#065f2f', fontWeight: 600 }}>
            Back to Sign In
          </Link>
          <Link to={isTerms ? '/privacy' : '/terms'} style={{ color: '#065f2f', fontWeight: 600 }}>
            {isTerms ? 'View Privacy Policy' : 'View Terms of Service'}
          </Link>
        </div>
      </div>
    </div>
  );
};
