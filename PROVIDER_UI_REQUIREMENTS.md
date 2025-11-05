# Provider UI and Functionality Requirements

## Overview
Providers manage their own appointments, availability, and business profile. They **NEVER** book appointments themselves - only customers book appointments with providers.

## Access Control
- ✅ Providers **MUST** only see their own appointments (never other providers' appointments)
- ✅ Providers **CANNOT** access customer booking pages (`/appointments`)
- ✅ Providers **CANNOT** book appointments (they are service providers, not customers)

---

## 1. Provider Dashboard (`/provider`)
**Purpose**: Main landing page after login, showing overview and quick stats

### UI Components:
- **Header Section**
  - Welcome message with provider name and business name
  - Subscription tier badge (FREE, BASIC, PROFESSIONAL, ENTERPRISE)
  - Subscription status indicator (active/cancelled/past_due)

- **Statistics Cards** (3-column grid)
  - **Total Appointments**: Count of all appointments (all time)
  - **Confirmed/Upcoming**: Count of confirmed future appointments
  - **Completed**: Count of completed appointments
  - Visual indicators (icons, trends)

- **Quick Actions Card**
  - "Manage Availability" button → `/provider/availability`
  - "Manage Appointments" button → `/provider/appointments`
  - "Subscription" button → `/provider/subscription`
  - "Profile Settings" button → `/provider/settings` (if needed)

- **Subscription Status Card**
  - Current tier display
  - Status (active/cancelled/past_due)
  - Upgrade button (if on FREE tier)
  - Link to subscription management

- **Upcoming Appointments Preview**
  - Next 5 upcoming appointments
  - Customer name and email
  - Date and time
  - Appointment reason/type
  - "View All" link to full appointments page

### Functionality:
- ✅ Real-time stats calculation
- ✅ Filter upcoming vs past appointments
- ✅ Navigation to other provider pages
- ✅ Subscription status display

---

## 2. Manage Appointments (`/provider/appointments`)
**Purpose**: View, filter, and manage all appointments for the provider

### UI Components:
- **Header**
  - Page title: "Manage Appointments"
  - Filter tabs/buttons:
    - All Appointments
    - Upcoming (future + CONFIRMED)
    - Past (completed/cancelled or past dates)
    - By Status (Confirmed, Completed, Cancelled)
  - Date range filter (optional)
  - Search bar (by customer name/email)

- **Upcoming Appointments Section**
  - Card/list view of confirmed future appointments
  - Each appointment shows:
    - Customer name (or "Guest" if not registered)
    - Customer email
    - Customer phone (if available)
    - Appointment date and time
    - Appointment reason/type
    - Duration (default 30 min)
    - Status badge (CONFIRMED)
    - Status dropdown to change: CONFIRMED → COMPLETED or CANCELLED
    - Notes field (if provider wants to add internal notes)
  - Sort options: Date (ascending), Time, Customer name

- **Past Appointments Section**
  - Card/list view of past or completed/cancelled appointments
  - Same information as upcoming, but read-only
  - Status badges (COMPLETED, CANCELLED)
  - Filter by month/year

- **Appointment Details Modal** (on click)
  - Full customer information
  - Appointment history with customer
  - Notes field (editable)
  - Status change option
  - Cancel/Reschedule options (if needed)

### Functionality:
- ✅ **IMPORTANT**: Only shows appointments for the logged-in provider
- ✅ Filter by status, date range
- ✅ Update appointment status (CONFIRMED → COMPLETED/CANCELLED)
- ✅ View customer details
- ✅ Add/edit internal notes
- ✅ Search appointments
- ✅ Export appointments (CSV/PDF) - optional
- ✅ Pagination for large lists

### API Requirements:
- GET `/api/appointments?providerId={providerId}` - Returns only this provider's appointments
- PATCH `/api/appointments` - Update appointment status (with ownership check)

---

## 3. Manage Availability (`/provider/availability`)
**Purpose**: Set recurring weekly availability and manage time slots

### UI Components:
- **Header**
  - Page title: "Manage Availability"
  - Subscription requirement notice (if on FREE tier)
  - Help text: "Set your weekly recurring availability. Customers can book during these times."

- **Weekly Schedule Grid**
  - 7 rows (one per day: Sunday-Saturday)
  - Each row shows:
    - Day name (e.g., "Monday")
    - Toggle switch: Available/Unavailable
    - Start time picker (24-hour format: HH:MM)
    - End time picker (24-hour format: HH:MM)
    - Visual indicator if day is available
  - Example default: Mon-Fri 9:00 AM - 5:00 PM

- **Bulk Actions**
  - "Set All Weekdays" button (Mon-Fri)
  - "Set All Weekend" button (Sat-Sun)
  - "Clear All" button
  - "Copy from [Day]" dropdown

- **Special Dates/Exceptions** (Advanced)
  - Calendar view to block specific dates
  - "Add Holiday/Vacation" button
  - List of blocked dates with remove option

- **Save Button**
  - Validates time ranges
  - Shows success/error toast
  - Disables during save

### Functionality:
- ✅ **IMPORTANT**: Only manages availability for logged-in provider
- ✅ Set recurring weekly schedule (day of week + time range)
- ✅ Enable/disable specific days
- ✅ Validate time ranges (start < end)
- ✅ Save availability slots
- ✅ Block specific dates (holidays, vacations)
- ✅ Preview available times in calendar view
- ✅ Requires BASIC+ subscription (enforced by API)

### API Requirements:
- GET `/api/providers/{providerId}/availability` - Returns provider's availability slots
- POST `/api/providers/{providerId}/availability` - Updates availability (requires ownership + subscription)

---

## 4. Subscription Management (`/provider/subscription`)
**Purpose**: View and manage subscription plans

### UI Components:
- **Current Subscription Card**
  - Current tier (FREE, BASIC, PROFESSIONAL, ENTERPRISE)
  - Status (active, cancelled, past_due)
  - Monthly appointment limit (if applicable)
  - Features included in current tier
  - Next billing date (if applicable)

- **Clerk Pricing Table**
  - Display available tiers
  - Feature comparison
  - Upgrade/Downgrade buttons
  - Payment method management

- **Usage Statistics** (if applicable)
  - Appointments used this month vs limit
  - Progress bar for tier limits

### Functionality:
- ✅ View current subscription
- ✅ Upgrade/downgrade plans
- ✅ View usage limits
- ✅ Manage payment methods
- ✅ Cancel subscription (with confirmation)

---

## 5. Provider Profile Settings (`/provider/settings`) - Optional
**Purpose**: Manage provider profile information

### UI Components:
- **Profile Information**
  - Name (editable)
  - Email (read-only, from Clerk)
  - Phone (editable)
  - Business name (editable)
  - Service type (dropdown/select)
  - Bio/description (textarea)
  - Profile image upload
  - Gender (dropdown)

- **Account Status**
  - Active/Inactive toggle
  - Account creation date

### Functionality:
- ✅ Update profile information
- ✅ Upload profile image
- ✅ Change service type
- ✅ Toggle account active status

---

## 6. Navigation & Access Control

### Provider Navigation (Navbar):
- ✅ "Dashboard" link → `/provider`
- ✅ "Manage Appointments" link → `/provider/appointments`
- ✅ "Availability" link → `/provider/availability`
- ✅ "Subscription" link → `/provider/subscription`
- ✅ "Settings" link → `/provider/settings` (if implemented)
- ❌ **NO** "Book Appointment" link (providers don't book)
- ❌ **NO** access to `/appointments` (customer booking page)

### Middleware/Routing Protection:
- ✅ Redirect providers away from `/appointments` → `/provider`
- ✅ Redirect providers away from customer booking flows
- ✅ Ensure `/provider/*` routes require provider authentication
- ✅ Show 403 Forbidden if provider tries to access other providers' data

---

## 7. API Endpoints Summary

### Appointments:
- `GET /api/appointments?providerId={id}` - Get provider's appointments only
- `PATCH /api/appointments` - Update appointment status (with ownership check)

### Availability:
- `GET /api/providers/{id}/availability` - Get provider's availability
- `POST /api/providers/{id}/availability` - Update availability (requires subscription)

### Provider:
- `GET /api/providers?clerkId={id}` - Get provider by Clerk ID
- `GET /api/providers/{id}` - Get provider details (with ownership check)
- `PATCH /api/providers/{id}` - Update provider profile (with ownership check)

---

## 8. Security & Data Isolation

### Critical Requirements:
1. ✅ **Providers ONLY see their own appointments**
   - API filters by `providerId` from authenticated user
   - No way to query other providers' appointments

2. ✅ **Providers CANNOT access customer booking pages**
   - Middleware redirects `/appointments` → `/provider` for providers
   - Navigation hides booking links for providers

3. ✅ **Providers CANNOT book appointments**
   - No booking UI shown to providers
   - API rejects booking requests from provider accounts

4. ✅ **Ownership verification**
   - All provider-specific endpoints verify ownership
   - `requireProviderOwnership()` checks before data access

---

## 9. User Experience Flow

### Provider Login Flow:
1. Provider signs in → Redirected to `/provider` (dashboard)
2. Dashboard shows stats and quick actions
3. Provider can navigate to:
   - Manage Appointments (view/manage their appointments)
   - Manage Availability (set weekly schedule)
   - Subscription (manage plan)
   - Settings (edit profile)

### Provider Workflow:
1. **Initial Setup**:
   - Complete onboarding → Create provider profile
   - Subscribe to plan (FREE/BASIC/PROFESSIONAL)
   - Set availability schedule

2. **Daily Operations**:
   - View upcoming appointments on dashboard
   - Manage appointments (mark completed, cancel)
   - Update availability if needed
   - View customer information

3. **Ongoing Management**:
   - Monitor appointment statistics
   - Adjust availability based on demand
   - Upgrade subscription if needed

---

## 10. Missing Features to Implement

### High Priority:
1. ❌ **Redirect providers from `/appointments`** - Add middleware protection
2. ❌ **Provider profile settings page** - Allow editing profile info
3. ❌ **Appointment notes field** - Allow providers to add internal notes
4. ❌ **Special dates/holidays** - Block specific dates in availability

### Medium Priority:
5. ❌ **Appointment search/filter** - Better filtering on appointments page
6. ❌ **Export appointments** - CSV/PDF export functionality
7. ❌ **Email notifications** - Notify provider of new appointments
8. ❌ **Calendar view** - Visual calendar for appointments

### Low Priority:
9. ❌ **Analytics dashboard** - Revenue, popular times, customer insights
10. ❌ **Customer history** - View all appointments with a specific customer
11. ❌ **Bulk operations** - Mark multiple appointments as completed

---

## Summary

Providers need a complete, isolated environment to:
- ✅ View and manage ONLY their own appointments
- ✅ Set and update their availability schedule
- ✅ Manage their subscription
- ✅ Update their profile information
- ❌ **NEVER** see other providers or access customer booking pages
- ❌ **NEVER** book appointments (they are service providers)

