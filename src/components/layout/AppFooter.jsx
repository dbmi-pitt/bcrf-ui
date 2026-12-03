'use client';
import * as CookieConsent from 'vanilla-cookieconsent';
import Image from 'next/image';

function AppFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="c-footer text-center text-lg-start">
      <div className="container p-4 pb-0">
        <section aria-label="Footer navigation">
          <div className="row mb-4">
            <div className="col col--filler"></div>
            <div className="col col-lg-6 col-xl-5 mx-auto my-3">
              <div className="c-footer__logos d-flex flex-column flex-md-row align-items-center justify-content-center">
                <Image
                  src="/imgs/bcrf-logo-pink-white-text.png"
                  className="w-fixed"
                  alt="BCRF Logo"
                  width={159}
                  height={101}
                />

                <span className="c-footer__divider d-none d-md-block"></span>

                <Image
                  src="/imgs/upitt-logo-white-text.png"
                  className="w-fixed c-footer__logo--Pitt"
                  alt="U-Pitt Logo"
                  width={229}
                  height={101}
                />
              </div>

              <p className="c-footer__meta c-footer__tagline my-4">
                A partnership between BCRF and{' '}
                <span> the University of Pittsburgh</span>
              </p>
            </div>
          </div>
        </section>
      </div>
      <div
        aria-label="Footer copyright"
        className="c-footer__meta bg--blue--primary--dk text-center p-3 position-relative"
      >
        &copy; Copyright {year}, Breast Cancer Research Foundation
        <a
          className="position-absolute end-0 top-50 translate-middle-y me-3 text-white"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            CookieConsent.showPreferences();
          }}
        >
          Cookie Preferences
        </a>
      </div>
    </footer>
  );
}

export default AppFooter;
