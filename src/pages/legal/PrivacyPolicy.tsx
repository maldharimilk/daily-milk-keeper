import { Link } from "react-router-dom";
import LegalPageShell from "@/components/legal/LegalPageShell";

const PrivacyPolicy = () => (
  <LegalPageShell title="Privacy Policy" lastUpdated="11 June 2026">
    <p>
      Maldhari (&quot;we&quot;, &quot;our&quot;, &quot;us&quot;) operates the Maldhari milk management
      application and website at{" "}
      <a href="https://maldhari.in" className="text-primary hover:underline">
        maldhari.in
      </a>
      . This policy explains what information we collect, how we use it, and your choices.
    </p>

    <h2>1. Who this applies to</h2>
    <p>
      This policy applies to dairy owners and staff who use the Maldhari seller app or web app
      (&quot;Dairy Users&quot;), and to anyone who opens a customer bill link shared by a Dairy User.
    </p>

    <h2>2. Information we collect</h2>
    <ul>
      <li>
        <strong>Account data:</strong> mobile number, name, language preference, and account PIN
        (stored in hashed form).
      </li>
      <li>
        <strong>Business data you enter:</strong> customer names, phone numbers, addresses, milk
        quantities, prices, payments, bills, expenses, and related dairy records.
      </li>
      <li>
        <strong>Subscription data:</strong> plan selected, payment status, UPI reference or app-store
        purchase token (for verifying subscription only).
      </li>
      <li>
        <strong>Technical data:</strong> device/browser type, approximate usage analytics, and error
        logs needed to keep the service reliable.
      </li>
    </ul>

    <h2>3. How we use information</h2>
    <ul>
      <li>Provide milk entry, billing, reporting, and cloud sync features.</li>
      <li>Authenticate your account and protect against unauthorized access.</li>
      <li>Process subscriptions and show your subscription status.</li>
      <li>Generate PDF bills and shareable bill links you choose to send to customers.</li>
      <li>Improve performance, fix bugs, and respond to support requests.</li>
    </ul>

    <h2>4. How data is stored and secured</h2>
    <p>
      Your data is stored on secure cloud infrastructure (Supabase). We use row-level security so each
      dairy account can access only its own records. We do not sell your personal data or customer
      lists to third parties.
    </p>

    <h2>5. Sharing with third parties</h2>
    <p>We share data only when needed to run the service:</p>
    <ul>
      <li>Cloud hosting and database providers (data processors).</li>
      <li>OTP/SMS providers for login verification.</li>
      <li>Google Play or Apple App Store when you purchase a subscription through those stores.</li>
      <li>Analytics providers (e.g. Vercel Analytics) in aggregated form.</li>
      <li>When required by law or to prevent fraud or abuse.</li>
    </ul>

    <h2>6. Customer bill links</h2>
    <p>
      If you share a bill link with a customer, they can view milk and billing details for that
      customer without a Maldhari account. Links use a unique token. You are responsible for sharing
      links only with the intended recipient.
    </p>

    <h2>7. Data retention</h2>
    <p>
      We keep your account and business data while your account is active. If you request account
      deletion, we will delete or anonymize your data within a reasonable period, except where we must
      retain records for legal or accounting reasons.
    </p>

    <h2>8. Your rights</h2>
    <p>
      You may request access, correction, or deletion of your account data by contacting us or using
      our{" "}
      <Link to="/delete-account" className="text-primary hover:underline">
        account deletion page
      </Link>
      . Indian users may also have rights under applicable data protection laws.
    </p>

    <h2>9. Children</h2>
    <p>
      Maldhari is a business tool for dairy vendors. It is not directed at children under 13, and we do
      not knowingly collect data from children.
    </p>

    <h2>10. Changes</h2>
    <p>
      We may update this policy from time to time. The &quot;Last updated&quot; date at the top will
      change when we do. Continued use of the service after changes means you accept the updated
      policy.
    </p>

    <h2>11. Contact</h2>
    <p>
      Questions about privacy? See our{" "}
      <Link to="/contact" className="text-primary hover:underline">
        Contact page
      </Link>
      .
    </p>
  </LegalPageShell>
);

export default PrivacyPolicy;
