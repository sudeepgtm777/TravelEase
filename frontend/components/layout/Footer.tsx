import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__logo">
        <Link href="/">
          <img src="/img/logo.png" alt="TravelEase logo" />
        </Link>
      </div>
      <ul className="footer__nav" />
      <p className="footer__copyright">
        &copy; by Travel Ease. All rights reserved.
      </p>
    </footer>
  );
}
