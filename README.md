# Maldhari Milk Management

A daily milk tracking and billing management system for dairy businesses.

## Features

- **Daily Milk Entry**: Track morning and evening milk collection for customers
- **Customer Management**: Add, edit, and manage customer details with default quantities
- **Billing System**: Generate daily and monthly bills automatically
- **Payment Tracking**: Record and track customer payments
- **Subscription-Based Access**: Users must pay subscription fees to access the app
- **Multiple Authentication Methods**: Email, Google, and Mobile OTP login options
- **UPI Payment Integration**: Easy subscription payment via UPI
- **Multi-language Support**: English and Gujarati language options
- **PDF Bill Generation**: Download customer bills as PDF files
- **Mobile Responsive**: Fully optimized for mobile devices
- **Admin Analytics**: View users, subscriptions, and payments overview

## Technologies

- **Frontend**: React 18 with TypeScript
- **Build Tool**: Vite
- **UI Library**: Shadcn UI components with Tailwind CSS
- **Backend**: Supabase (Authentication, Database)
- **Routing**: React Router DOM
- **State Management**: React Context API
- **Payment**: UPI integration

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Supabase account (for database and authentication)
- Vercel account (for deployment)

### Installation

```sh
# Clone the repository
git clone <YOUR_GIT_URL>

# Navigate to the project directory
cd daily-milk-keeper-main

# Install dependencies
npm install

# Create .env file with Supabase credentials
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_UPI_ID=your_upi_id@upi

# Start development server
npm run dev
```

### Build for Production

```sh
npm run build
```

## Deployment

This project is deployed on Vercel with automatic deployments from GitHub.

To deploy manually:
1. Connect your GitHub repository to Vercel
2. Add environment variables in Vercel dashboard
3. Deploy

## Environment Variables

Required environment variables:
- `VITE_SUPABASE_URL`: Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Your Supabase anonymous key
- `VITE_UPI_ID`: Your UPI ID for payment collection (e.g., `yourid@upi`)
- `SMS_PROVIDER`: SMS provider name (e.g., `2factor`)
- `SMS_API_KEY`: SMS API key for OTP

## Admin Access

Visit `/admin` route to view:
- Total users count
- Active subscriptions count
- Total payments and revenue
- Users list with subscription details
- Payment transactions list

## License

Private project - All rights reserved
