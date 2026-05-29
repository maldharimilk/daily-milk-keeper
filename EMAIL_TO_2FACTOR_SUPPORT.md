# Email Template for 2Factor.in Support

## Subject:
**Request: Disable Voice Call Fallback - OTP Delivery via SMS Only**

---

## Email Body:

Dear 2Factor.in Support Team,

We are using your API to send OTP via SMS using a DLT-approved template. However, we are receiving OTP via **voice calls** instead of **SMS**, and we need SMS-only delivery.

### API Details:

**We are trying two different endpoints:**

**Option 1: R1 Transactional SMS API (Current Implementation)**
```
GET https://2factor.in/API/R1/?module=TRANS_SMS&apikey=03d8448b-ed90-11f0-a6b2-0200cd936042&to=91{MOBILE}&from=MALDHR&msg={MESSAGE}&peid=1701176804294806823&ctid=1707176829856100726
```

**Example:**
```
GET https://2factor.in/API/R1/?module=TRANS_SMS&apikey=03d8448b-ed90-11f0-a6b2-0200cd936042&to=919825963117&from=MALDHR&msg=Your%20OTP%20for%20Maldhari%20login%20is%20123456.%20Do%20not%20share%20with%20anyone.%20MALDHR&peid=1701176804294806823&ctid=1707176829856100726
```

**Option 2: AUTOGEN2 (Previous Implementation)**
```
GET https://2factor.in/API/V1/03d8448b-ed90-11f0-a6b2-0200cd936042/SMS/+91{MOBILE}/AUTOGEN2/1707176829856100726
```

**Example:**
```
GET https://2factor.in/API/V1/03d8448b-ed90-11f0-a6b2-0200cd936042/SMS/+919825963117/AUTOGEN2/1707176829856100726
```

**API Key:** `03d8448b-ed90-11f0-a6b2-0200cd936042`

**Template ID (CT ID):** `1707176829856100726`

**Principal Entity ID (PE ID):** `1701176804294806823`

**Sender ID:** `MALDHR`

**DLT Template Text:**
```
Your OTP for Maldhari login is {#var#}. Do not share with anyone. MALDHR
```

**DLT Status:** ✅ Fully Approved (PE/TE chain approved)

### Issue:

- OTP is being delivered via **voice call** instead of **SMS**
- We need **SMS-only delivery** (no voice call fallback)
- Our DLT template is fully approved and should work for SMS

### Request:

1. Please **disable voice call fallback** for our account/template
2. Ensure **SMS-only delivery** for template ID `1707176829856100726`
3. Confirm if we should use a different API endpoint for SMS-only DLT templates
4. Verify account settings are configured correctly for SMS delivery

### Verification Endpoint:

We are using `VERIFY3` endpoint for OTP verification:
```
GET https://2factor.in/API/V1/03d8448b-ed90-11f0-a6b2-0200cd936042/SMS/VERIFY3/91{MOBILE}/{OTP}
```

Please let us know:
- What changes need to be made on your end?
- Do we need to modify our API calls?
- What is the correct configuration for SMS-only delivery?

Thank you for your assistance.

Best regards,
[Your Name]
[Your Email]
[Your Phone Number]

---

**Note:** Copy the email body above and send it to 2Factor.in support. Make sure to fill in your contact details at the bottom.
