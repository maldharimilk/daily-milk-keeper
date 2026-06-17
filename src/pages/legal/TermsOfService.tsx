import { Link } from "react-router-dom";
import LegalPageShell from "@/components/legal/LegalPageShell";

const TermsOfService = () => (
  <LegalPageShell title="Terms of Service" lastUpdated="11 June 2026">
    <p>
      These Terms of Service (&quot;Terms&quot;) govern your use of Maldhari at{" "}
      <a href="https://maldhari.in" className="text-primary hover:underline">
        maldhari.in
      </a>{" "}
      and related mobile applications. By creating an account or using the service, you agree to
      these Terms.
    </p>

    <h2>1. The service</h2>
    <p>
      Maldhari provides software for dairy vendors to manage customers, daily milk entries, billing,
      payments, expenses, and reports. Features may change over time as we improve the product.
    </p>

    <h2>2. Your account</h2>
    <ul>
      <li>You must provide accurate registration information.</li>
      <li>You are responsible for keeping your PIN secure and for activity under your account.</li>
      <li>You must be legally able to enter into this agreement in India.</li>
    </ul>

    <h2>3. Your data and responsibilities</h2>
    <p>
      You own the business data you enter (customer details, milk records, bills, etc.). You are
      responsible for the accuracy of that data and for complying with applicable laws when billing
      customers or sharing bill links.
    </p>

    <h2>4. Subscriptions and payments</h2>
    <ul>
      <li>
        Paid plans are billed as described on the pricing page (monthly or yearly subscription).
      </li>
      <li>
        Web subscriptions may be paid via UPI as shown in the app. Play Store and App Store
        subscriptions are billed by Google or Apple under their respective terms.
      </li>
      <li>
        Subscription fees are for access to Maldhari software only—not for milk sold to your
        customers. Customer milk payments remain between you and your customers.
      </li>
      <li>Refunds follow the policy of the payment channel used (UPI/admin approval, Google Play, or Apple).</li>
    </ul>

    <h2>5. Acceptable use</h2>
    <p>You agree not to:</p>
    <ul>
      <li>Use the service for unlawful purposes or to harass others.</li>
      <li>Attempt to access another user&apos;s data without authorization.</li>
      <li>Reverse engineer, overload, or disrupt the platform.</li>
      <li>Upload malware or misleading content.</li>
    </ul>

    <h2>6. Availability</h2>
    <p>
      We aim for high availability but do not guarantee uninterrupted service. Maintenance, network
      issues, or third-party outages may cause temporary downtime. We are not liable for business
      losses caused by downtime beyond our reasonable control.
    </p>

    <h2>7. Intellectual property</h2>
    <p>
      Maldhari software, branding, and documentation are owned by us or our licensors. You receive a
      limited, non-exclusive license to use the service for your dairy business while your
      subscription is active.
    </p>

    <h2>8. Disclaimer</h2>
    <p>
      The service is provided &quot;as is&quot; for business record-keeping. We do not provide tax,
      legal, or accounting advice. You remain responsible for your business compliance and customer
      disputes.
    </p>

    <h2>9. Limitation of liability</h2>
    <p>
      To the maximum extent permitted by law, our total liability for any claim related to the
      service is limited to the subscription fees you paid to us in the twelve months before the
      claim.
    </p>

    <h2>10. Termination</h2>
    <p>
      You may stop using the service at any time. We may suspend or terminate accounts that violate
      these Terms or pose a security risk. Upon termination, your right to use the service ends;
      data handling is described in our{" "}
      <Link to="/privacy" className="text-primary hover:underline">
        Privacy Policy
      </Link>
      .
    </p>

    <h2>11. Governing law</h2>
    <p>
      These Terms are governed by the laws of India. Courts in Gujarat, India shall have jurisdiction,
      subject to applicable consumer protection laws.
    </p>

    <h2>12. Contact</h2>
    <p>
      For questions about these Terms, visit our{" "}
      <Link to="/contact" className="text-primary hover:underline">
        Contact page
      </Link>
      .
    </p>
  </LegalPageShell>
);

export default TermsOfService;
