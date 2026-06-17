import { Link } from "react-router-dom";
import LegalPageShell from "@/components/legal/LegalPageShell";

const CookiePolicy = () => (
  <LegalPageShell title="Cookie Policy" lastUpdated="11 June 2026">
    <p>
      This Cookie Policy explains how Maldhari uses cookies and similar technologies on{" "}
      <a href="https://maldhari.in" className="text-primary hover:underline">
        maldhari.in
      </a>
      .
    </p>

    <h2>1. What are cookies?</h2>
    <p>
      Cookies are small text files stored on your device. They help websites remember your preferences
      and understand how the site is used.
    </p>

    <h2>2. How we use cookies</h2>
    <ul>
      <li>
        <strong>Essential:</strong> keep you signed in, remember language choice, and enable core app
        features (including PWA install state).
      </li>
      <li>
        <strong>Analytics:</strong> we use privacy-focused analytics (such as Vercel Analytics) to
        understand page views and performance. This helps us improve speed and reliability.
      </li>
    </ul>

    <h2>3. Local storage</h2>
    <p>
      The app also uses browser local storage to cache your dairy data for offline access and faster
      loading. This is functional storage tied to your account usage, not advertising.
    </p>

    <h2>4. Third-party cookies</h2>
    <p>
      Payment or login flows may involve third parties (e.g. OTP providers). Those services may set
      their own cookies under their policies.
    </p>

    <h2>5. Your choices</h2>
    <p>
      You can clear cookies and site data from your browser settings. Blocking essential cookies may
      prevent login or sync from working correctly.
    </p>

    <h2>6. More information</h2>
    <p>
      See our{" "}
      <Link to="/privacy" className="text-primary hover:underline">
        Privacy Policy
      </Link>{" "}
      for how we handle personal data, or{" "}
      <Link to="/contact" className="text-primary hover:underline">
        contact us
      </Link>{" "}
      with questions.
    </p>
  </LegalPageShell>
);

export default CookiePolicy;
