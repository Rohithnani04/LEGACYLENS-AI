'use client';

/**
 * Footer Component
 * 
 * Simple footer with copyright and links.
 */

import Link from 'next/link';

/**
 * Footer Component
 */
export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-left">
          <p className="footer-copyright">
            © {currentYear} IBM Corporation. All rights reserved.
          </p>
        </div>
        
        <div className="footer-right">
          <Link href="/about" className="footer-link">
            About
          </Link>
          <Link href="/docs" className="footer-link">
            Documentation
          </Link>
          <Link href="/support" className="footer-link">
            Support
          </Link>
          <Link href="/privacy" className="footer-link">
            Privacy
          </Link>
        </div>
      </div>
    </footer>
  );
}

// Made with Bob