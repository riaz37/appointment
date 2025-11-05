# Route Separation - Customer vs Provider vs Admin

## Overview
This document outlines the proper separation of routes between customers, providers, and admins.

---

## Customer Routes (Customer Access Only)

### `/dashboard`
- **Purpose**: Customer dashboard with overview and quick actions
- **Access**: Customers only
- **Protection**: Redirects providers → `/provider`, admins → `/admin`
- **Features**:
  - View customer appointments
  - Quick actions (Book Appointment, Voice Assistant, Become Provider)
  - Appointment statistics

### `/appointments`
- **Purpose**: Customer booking page to book appointments with providers
- **Access**: Customers only
- **Protection**: Redirects providers → `/provider`, admins → `/admin`
- **Features**:
  - Select provider
  - Select date and time
  - Confirm and book appointment
  - View existing customer appointments

### `/voice`
- **Purpose**: AI Voice Assistant for booking appointments
- **Access**: Customers only (with PROFESSIONAL subscription)
- **Protection**: Redirects providers → `/provider`, admins → `/admin`
- **Features**:
  - Voice-based appointment booking
  - AI assistant integration

---

## Provider Routes (Provider Access Only)

### `/provider`
- **Purpose**: Provider dashboard with stats and quick actions
- **Access**: Providers only
- **Protection**: Requires provider role via `requireProvider()`
- **Features**:
  - Appointment statistics (total, confirmed, completed)
  - Quick actions (Manage Availability, Manage Appointments, Subscription)
  - Upcoming appointments preview
  - Subscription status

### `/provider/appointments`
- **Purpose**: Manage provider's appointments
- **Access**: Providers only (own appointments only)
- **Protection**: Requires provider role, filters by `providerId`
- **Features**:
  - View all appointments for this provider
  - Filter by status (Confirmed, Completed, Cancelled)
  - Update appointment status
  - View customer details

### `/provider/availability`
- **Purpose**: Set and manage weekly availability schedule
- **Access**: Providers only (with BASIC+ subscription)
- **Protection**: Requires provider role and subscription
- **Features**:
  - Set weekly recurring availability
  - Block specific dates
  - Time slot management

### `/provider/subscription`
- **Purpose**: Manage subscription plans
- **Access**: Providers only
- **Protection**: Requires provider role
- **Features**:
  - View current subscription
  - Upgrade/downgrade plans
  - Manage payment methods

### `/provider/onboarding`
- **Purpose**: Become a provider (onboarding flow)
- **Access**: Anyone (customers who want to become providers)
- **Protection**: Public access (but checks if already a provider)

---

## Admin Routes (Admin Access Only)

### `/admin`
- **Purpose**: Admin dashboard
- **Access**: Admins only
- **Protection**: Requires admin role
- **Features**:
  - Platform-wide statistics
  - User management
  - Provider management

---

## Route Protection Strategy

### Server-Side Protection (Recommended)
- Each route checks user role using `getAuthenticatedUser()` or `requireProvider()`
- Redirects unauthorized users to appropriate dashboard
- Implemented in server components (page.tsx files)

### Client-Side UI Protection
- Navbar shows role-specific links only
- Customers see: Dashboard, Book Appointment, Voice, Become Provider
- Providers see: Dashboard, Appointments, Availability
- Admins see: Dashboard only

### API Protection
- All API endpoints verify user role and ownership
- Providers can only access their own data
- Uses `requireProviderOwnership()` for provider-specific endpoints

---

## Navigation Structure

### Customer Navigation (Navbar)
```
Dashboard → /dashboard
Book Appointment → /appointments
Voice → /voice
Become a Provider → /provider/onboarding
```

### Provider Navigation (Navbar)
```
Dashboard → /provider
Appointments → /provider/appointments
Availability → /provider/availability
```

### Admin Navigation (Navbar)
```
Dashboard → /admin
```

---

## Key Security Rules

1. **Providers CANNOT access customer booking pages**
   - `/appointments` → Redirects to `/provider`
   - `/voice` → Redirects to `/provider`
   - `/dashboard` → Redirects to `/provider`

2. **Providers CANNOT book appointments**
   - Providers are service providers, not customers
   - Booking UI is hidden from providers
   - API rejects booking requests from provider accounts (if attempted)

3. **Providers ONLY see their own appointments**
   - All appointment queries filtered by `providerId`
   - API endpoints verify ownership
   - No way to query other providers' appointments

4. **Customers CANNOT access provider management pages**
   - `/provider/*` routes require provider role
   - Redirects to `/dashboard` if not a provider

---

## Implementation Details

### Page Structure
```
/appointments/page.tsx (Server Component)
  ├─ Checks user role
  ├─ Redirects providers → /provider
  └─ Renders AppointmentsPageClient.tsx (Client Component)

/provider/page.tsx (Server Component)
  ├─ Requires provider role
  └─ Renders ProviderDashboardClient.tsx (Client Component)
```

### Navigation Component
- `Navbar.tsx` dynamically shows links based on `isProvider` and `isAdmin` state
- Role detection via API calls (client-side check)
- Server-side redirects provide additional protection

---

## Testing Checklist

- [ ] Customer can access `/dashboard`, `/appointments`, `/voice`
- [ ] Customer cannot access `/provider/*` (except onboarding)
- [ ] Provider can access `/provider/*` routes
- [ ] Provider cannot access `/appointments`, `/voice`, `/dashboard`
- [ ] Provider only sees their own appointments
- [ ] Admin can access `/admin`
- [ ] Admin cannot access `/provider/*` or customer routes
- [ ] Unauthenticated users redirected to `/`
- [ ] Logo link redirects to correct dashboard based on role

