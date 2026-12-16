import type { ComponentProps } from 'react';
import type Ionicons from '@expo/vector-icons/Ionicons';
import type { Href } from 'expo-router';
import { routes } from '@/routes';

export type HelpIconName = ComponentProps<typeof Ionicons>['name'];

export type HelpAction = {
  label: string;
  route: Href;
  icon?: HelpIconName;
};

export type HelpTopic = {
  id: string;
  category: 'guide' | 'troubleshooting';
  icon: HelpIconName;
  title: string;
  summary: string;
  steps: string[];
  note?: string;
  action?: HelpAction;
};

export type RoleHelpManual = {
  introTitle: string;
  introBody: string;
  topics: HelpTopic[];
  stillNeedHelp: { title: string; body: string }[];
};

export const RENTER_HELP_MANUAL: RoleHelpManual = {
  introTitle: 'BoardPoint Renter Guide',
  introBody:
    'Search verified boarding houses in Dapitan City, personalize your room preferences, submit rental requests, and track bills and maintenance in one place.',
  topics: [
    {
      id: 'renter-getting-started',
      category: 'guide',
      icon: 'rocket-outline',
      title: 'A. Getting Started',
      summary: 'Create your renter account, verify your email, and sign in.',
      steps: [
        'Open BoardPoint and tap Get Started.',
        'Select Renter as your account role.',
        'Enter your full name, username (3–30 characters), email address, password, and 11-digit Philippine mobile number starting with 09 (for example, 09079195314).',
        'Optionally add your emergency contact name, relationship, and 11-digit mobile number.',
        'Complete email confirmation from your inbox if prompted.',
        'Sign in using your email or username and password.',
      ],
    },
    {
      id: 'renter-navigation',
      category: 'guide',
      icon: 'compass-outline',
      title: 'B. Navigating BoardPoint',
      summary: 'Learn what each bottom tab and Home shortcut does.',
      steps: [
        'Home: Search boarding houses, view Top Picks or Discover Rooms and Nearby Rooms, and use the circular shortcuts (Maintenance, Rental Requests, Explore Map, Preferences).',
        'Saved: Review and manage properties and rooms you have bookmarked.',
        'Notifications: Read updates about rental requests, bills, and maintenance.',
        'Payments: Inspect issued rent bills, due dates, remaining balances, recorded payments, and receipts.',
        'Profile: Update your cover photo, avatar, personal details, Room Preferences, security info, and Sign Out.',
      ],
    },
    {
      id: 'renter-finding-house',
      category: 'guide',
      icon: 'search-outline',
      title: 'C. Finding a Boarding House',
      summary: 'Search by property name, room label, address, or barangay.',
      steps: [
        'Open Home and tap the search bar ("Find your ideal boarding house...").',
        'Type a full or partial property name, room label, street address, or barangay, then press Enter/Search or tap the search icon.',
        'Browse matching published rooms, or filter by category chips and sort options.',
        'Tap a card to open Room Details and review photos, monthly rent, location, availability, and amenities.',
        'Tap the heart icon to save a listing for comparison.',
      ],
      note: 'Only published, available, and authorized properties appear in search results. Draft, hidden, or unavailable listings are excluded.',
      action: { label: 'Browse Rooms', route: routes.renterRooms, icon: 'bed-outline' },
    },
    {
      id: 'renter-map-location',
      category: 'guide',
      icon: 'map-outline',
      title: 'D. Using Location & Map Features',
      summary: 'Explore Dapitan City listings and set your preferred search radius.',
      steps: [
        'Tap Explore Map on Home or open Step 1 of Room Preferences.',
        'Pan or zoom the map around Dapitan City, or search for a Dapitan barangay or landmark.',
        'Adjust your search radius slider to see nearby accommodations.',
        'Check Nearby Rooms on Home to see listings sorted by proximity to your selected origin.',
      ],
      note: 'General property-name search checks all eligible listings regardless of your saved budget or radius, while Nearby Rooms and Top Picks use your saved location and preferences. Displayed distances are straight-line distances, not road-travel routes.',
      action: { label: 'Explore Nearby', route: routes.renterRoomsNearby, icon: 'location-outline' },
    },
    {
      id: 'renter-preferences',
      category: 'guide',
      icon: 'options-outline',
      title: 'E. Setting Room Preferences',
      summary: 'Complete the four-step wizard to personalize Top Picks.',
      steps: [
        'Step 1 — Location: Pick a verified Dapitan City origin and search radius.',
        'Step 2 — Budget & Room: Set minimum and maximum monthly budget, room type, occupants, and earliest move-in date.',
        'Step 3 — Preferences: Toggle must-have amenities, nice-to-have amenities, and preferred house rules.',
        'Step 4 — Review: Confirm your selections and save your preferences.',
      ],
      action: { label: 'Open Room Preferences', route: routes.preferences, icon: 'options-outline' },
    },
    {
      id: 'renter-saved',
      category: 'guide',
      icon: 'heart-outline',
      title: 'F. Saving Properties & Rooms',
      summary: 'Shortlist rooms and manage your saved list.',
      steps: [
        'Tap the heart button on any listing card or on Room Details.',
        'Open Saved from the bottom navigation bar to compare shortlisted rooms.',
        'Tap the heart button again to remove a room you no longer need.',
      ],
      action: { label: 'Open Saved Rooms', route: routes.renterSaved, icon: 'heart-outline' },
    },
    {
      id: 'renter-rental-requests',
      category: 'guide',
      icon: 'document-text-outline',
      title: 'G. Submitting & Tracking Rental Requests',
      summary: 'Apply for an available room and follow landlord responses.',
      steps: [
        'Open an available room and review its rent, occupancy, and house rules.',
        'Tap Request Room to complete and submit your rental request.',
        'Open Rental Requests from Home to monitor your request status (pending, approved, rejected, or withdrawn).',
      ],
      note: 'Submitting or having a request approved does not create an active tenancy until the landlord completes your tenancy registration.',
      action: { label: 'View Rental Requests', route: routes.renterApplications, icon: 'document-text-outline' },
    },
    {
      id: 'renter-tenancy',
      category: 'guide',
      icon: 'home-outline',
      title: 'H. Managing an Active Tenancy',
      summary: 'View your lease details, rent schedule, and maintenance access.',
      steps: [
        'Once your landlord registers your tenancy, Your Home appears on your Home screen and in Profile.',
        'Open Tenancy Details to review your property and room name, lease period, monthly rent, deposit, rent due day, and landlord contact information.',
        'Use Maintenance actions from Home or Tenancy Details whenever an issue arises.',
      ],
      action: { label: 'Open Tenancy Details', route: routes.renterTenancy, icon: 'home-outline' },
    },
    {
      id: 'renter-payments',
      category: 'guide',
      icon: 'card-outline',
      title: 'I. Bills, Payments & Receipts',
      summary: 'Track rent bills, shared expenses, and recorded payments.',
      steps: [
        'Open Payments from the bottom navigation bar.',
        'Review issued rent bills, due dates, remaining balances, and any shared expense charges.',
        'Inspect recorded payments and open available transaction receipts.',
        'Contact your landlord directly if any bill amount or recorded payment looks incorrect.',
      ],
      note: 'BoardPoint records and tracks rent bills, shared expenses, and landlord-recorded payments; it does not transfer funds through an online payment gateway.',
      action: { label: 'Open Payments', route: routes.renterPayments, icon: 'card-outline' },
    },
    {
      id: 'renter-maintenance',
      category: 'guide',
      icon: 'construct-outline',
      title: 'J. Reporting Maintenance Problems',
      summary: 'Submit issue reports with photos and track updates.',
      steps: [
        'Tap Maintenance on Home or open Report a maintenance issue from your active tenancy.',
        'Describe the problem clearly and attach supporting photos if available.',
        'Submit the report and track status updates in Maintenance.',
      ],
      note: 'For urgent safety or emergency concerns, contact your landlord directly and seek local emergency assistance.',
      action: { label: 'Report Maintenance', route: routes.renterReportIssue, icon: 'construct-outline' },
    },
    {
      id: 'renter-notifications',
      category: 'guide',
      icon: 'notifications-outline',
      title: 'K. Managing Notifications',
      summary: 'Filter alerts and adjust device notification preferences.',
      steps: [
        'Open Notifications from the bottom navigation bar to read updates.',
        'Open Profile > Account & Security > Notification Preferences to toggle rent reminders, maintenance updates, and billing receipts.',
      ],
      note: 'Renter notification preferences are saved locally on this device. Important account and security notices remain active.',
      action: {
        label: 'Notification Preferences',
        route: routes.renterSetting('notifications'),
        icon: 'notifications-outline',
      },
    },
    {
      id: 'renter-profile',
      category: 'guide',
      icon: 'person-outline',
      title: 'L. Managing Profile & Account Settings',
      summary: 'Update photos, personal info, emergency contact, and sign out safely.',
      steps: [
        'Open Profile from the bottom navigation bar.',
        'Tap the camera icons on your cover photo or avatar to update your photos.',
        'Tap Edit Profile to update your name, email, username, 11-digit mobile number, or emergency contact details.',
        'Use Password & Security to review your sign-in method, and tap Sign Out at the bottom of Profile to end your session.',
      ],
      note: 'Account verification status and role permissions are managed by the system and cannot be edited manually.',
      action: { label: 'Edit Profile', route: routes.renterProfileEdit, icon: 'create-outline' },
    },

    // Troubleshooting
    {
      id: 'tr-signin',
      category: 'troubleshooting',
      icon: 'log-in-outline',
      title: 'Cannot Sign In',
      summary: 'Check credentials, email confirmation, and connectivity.',
      steps: [
        'Double-check your email address or username and password.',
        'If you just registered, open the confirmation link sent to your email before signing in.',
        'Use Forgot Password on the Sign In screen if you need to reset your password.',
        'Verify your internet connection and try again.',
      ],
    },
    {
      id: 'tr-search',
      category: 'troubleshooting',
      icon: 'search-circle-outline',
      title: 'Property Does Not Appear in Search',
      summary: 'Narrow down spelling, filters, or listing eligibility.',
      steps: [
        'Check the spelling of the property name, room, or barangay, or try a shorter partial keyword.',
        'Clear any active category chip on the Rooms screen.',
        'Press Enter or tap the search icon to refresh listings from Supabase.',
        'Confirm with the landlord that the property is published and has at least one available room.',
      ],
    },
    {
      id: 'tr-recommendations',
      category: 'troubleshooting',
      icon: 'sparkles-outline',
      title: 'No Recommended Rooms',
      summary: 'Broaden saved preferences or use general search.',
      steps: [
        'Open Room Preferences and widen your budget range or search radius.',
        'Review your Must-Have Amenities to make sure they are not overly restrictive.',
        'Use the Home search bar for general property search, which does not exclude rooms based on saved preferences.',
      ],
    },
    {
      id: 'tr-request-pending',
      category: 'troubleshooting',
      icon: 'time-outline',
      title: 'Rental Request Is Pending',
      summary: 'Track status and avoid duplicate submissions.',
      steps: [
        'Open Rental Requests from Home to confirm the current status.',
        'Wait for the landlord to review and respond to your request.',
        'Avoid submitting duplicate requests for the same room.',
      ],
    },
    {
      id: 'tr-bills-missing',
      category: 'troubleshooting',
      icon: 'receipt-outline',
      title: 'Bills or Payments Are Missing',
      summary: 'Check tenancy status and landlord billing records.',
      steps: [
        'Confirm that your landlord has registered an active tenancy for your account.',
        'Reopen the Payments tab to refresh your latest bills and recorded payments.',
        'Contact your landlord if an issued bill or payment receipt is missing or incorrect.',
      ],
    },
    {
      id: 'tr-maintenance',
      category: 'troubleshooting',
      icon: 'alert-circle-outline',
      title: 'Maintenance Report Not Resolved',
      summary: 'Check ticket status and follow up for urgent issues.',
      steps: [
        'Open Maintenance to check the current ticket status and any notes.',
        'If the issue is urgent or affects safety, contact your landlord directly.',
      ],
    },
    {
      id: 'tr-profile-save',
      category: 'troubleshooting',
      icon: 'save-outline',
      title: 'Profile Changes Are Not Saving',
      summary: 'Check validation rules, username availability, and network.',
      steps: [
        'Confirm your mobile and emergency contact numbers are 11 digits starting with 09.',
        'If changing your email, enter your current password and confirm via the email sent to your new address.',
        'If changing your username, choose a unique 3–30 character username.',
        'Check your internet connection and tap Save Changes again.',
      ],
    },
    {
      id: 'tr-photo-upload',
      category: 'troubleshooting',
      icon: 'image-outline',
      title: 'Photograph Cannot Be Uploaded',
      summary: 'Verify media permissions, file format, and connection.',
      steps: [
        'Allow photo library permissions in your device settings when prompted.',
        'Choose a standard JPEG or PNG image and retry with a stable internet connection.',
      ],
    },
    {
      id: 'tr-app-loading',
      category: 'troubleshooting',
      icon: 'refresh-outline',
      title: 'Application Is Not Loading',
      summary: 'Retry failed requests and check connectivity.',
      steps: [
        'Check your Wi-Fi or mobile data connection.',
        'Tap Try again on any error banner, or close and reopen BoardPoint.',
      ],
    },
  ],
  stillNeedHelp: [
    {
      title: 'Accommodation, lease, or billing questions',
      body: 'Contact your landlord directly using the contact details shown on your Tenancy Details or listing page.',
    },
    {
      title: 'Account or application issues',
      body: 'Review the troubleshooting steps above, verify your internet connection, and retry the action.',
    },
  ],
};

export const LANDLORD_HELP_MANUAL: RoleHelpManual = {
  introTitle: 'BoardPoint Landlord Guide',
  introBody:
    'Manage your verification, properties, rooms, rental requests, tenants, rent bills, shared expenses, and maintenance tickets in one mobile workspace.',
  topics: [
    {
      id: 'landlord-registration-verification',
      category: 'guide',
      icon: 'shield-checkmark-outline',
      title: 'A. Registration & Landlord Verification',
      summary: 'Create a landlord account and submit verification documents.',
      steps: [
        'Open BoardPoint, tap Get Started, and choose Landlord.',
        'Complete your full name, username, email, 11-digit Philippine mobile number (09XXXXXXXXX), and password, then confirm your email.',
        'Open Landlord Verification from Profile or the prompt after sign-in.',
        'Upload your required verification documents and submit for admin review.',
      ],
      note: 'Verification status is read-only and updated only by BoardPoint administrators. Publishing properties requires an approved verification status.',
      action: { label: 'Landlord Verification', route: routes.landlordVerification, icon: 'shield-checkmark-outline' },
    },
    {
      id: 'landlord-navigation',
      category: 'guide',
      icon: 'compass-outline',
      title: 'B. Navigating the Landlord Dashboard',
      summary: 'Understand the five bottom tabs and Home management shortcuts.',
      steps: [
        'Home: View your properties, occupancy summary, Needs Attention alerts, recent transactions, and quick shortcuts (Record Payment, Create Bill, Add Tenant, Add Property).',
        'Properties: Create, edit, pin on the Dapitan map, and publish properties and rooms.',
        'Tenants: Review rental requests, register tenants, and manage active tenancies.',
        'Finances: Create rent bills, record payments, track shared expenses, and generate billing statements.',
        'Profile: Update your photos, Edit Profile (including username), Notification Preferences, and Sign Out.',
      ],
    },
    {
      id: 'landlord-properties-rooms',
      category: 'guide',
      icon: 'business-outline',
      title: 'C. Creating Properties & Adding Rooms',
      summary: 'Publish eligible properties so renters can discover them in search.',
      steps: [
        'Open Properties (or tap Add Property on Home) and fill in the property name, description, address, Dapitan City barangay, map pin, contact details, amenities, and photos.',
        'Add one or more rooms with room label, room type, monthly rent, capacity, availability (Available), furnishings, and photos.',
        'Set the property status to Published when all required fields are complete.',
      ],
      note: 'Renters can immediately search published properties by name, room label, address, or barangay.',
      action: { label: 'Open Properties', route: routes.landlordProperties, icon: 'business-outline' },
    },
    {
      id: 'landlord-tenants-requests',
      category: 'guide',
      icon: 'people-outline',
      title: 'D. Rental Requests & Tenant Management',
      summary: 'Respond to renter applications and manage active tenancies.',
      steps: [
        'Open Tenants to view incoming rental requests and your Tenant Directory.',
        'Review request details and approve or decline pending applications.',
        'Use Add Tenant to register a tenant and link them to a property, room, monthly rent, and lease dates.',
      ],
      action: { label: 'Open Tenants', route: routes.landlordTenants, icon: 'people-outline' },
    },
    {
      id: 'landlord-finances',
      category: 'guide',
      icon: 'wallet-outline',
      title: 'E. Bills, Payments, Shared Expenses & Statements',
      summary: 'Manage rent billing, recorded payments, and expense allocations.',
      steps: [
        'Open Finances to view Rent Bills, Recorded Payments, Shared Expenses, and Statements.',
        'Create rent bills for active tenancies and record payments when tenants pay.',
        'Add shared expenses (such as utilities) to calculate tenant allocations.',
        'Generate and review monthly tenant billing statements.',
      ],
      note: 'BoardPoint records and organizes billing and payment entries; it does not process electronic bank or e-wallet transfers directly.',
      action: { label: 'Open Finances', route: routes.landlordBills, icon: 'wallet-outline' },
    },
    {
      id: 'landlord-maintenance',
      category: 'guide',
      icon: 'construct-outline',
      title: 'F. Managing Maintenance Tickets',
      summary: 'Review and update renter-reported property issues.',
      steps: [
        'Open Maintenance from Needs Attention or your dashboard.',
        'Inspect the tenant’s issue description and attached photos, then update the ticket status as work progresses.',
      ],
      action: { label: 'Open Maintenance', route: routes.landlordMaintenance, icon: 'construct-outline' },
    },
    {
      id: 'landlord-notifications',
      category: 'guide',
      icon: 'notifications-outline',
      title: 'G. Notification Preferences',
      summary: 'Control which in-app alert categories appear in your center.',
      steps: [
        'Open Profile > Account & Security > Notification Preferences.',
        'Toggle individual alert categories on or off.',
      ],
      note: 'Preferences are stored on this device. Overdue and due-soon rent alerts always remain visible in Needs Attention.',
      action: {
        label: 'Notification Preferences',
        route: routes.landlordNotificationSettings,
        icon: 'notifications-outline',
      },
    },
    {
      id: 'landlord-profile-username',
      category: 'guide',
      icon: 'person-outline',
      title: 'H. Editing Profile, Username & Sign Out',
      summary: 'Update your landlord identity, username, and 11-digit phone.',
      steps: [
        'Open Profile and tap Edit Profile (or the camera buttons for cover/avatar photos).',
        'Edit your full name, email, username (3–30 characters), or 11-digit mobile number (09XXXXXXXXX), then tap Save Changes.',
        'After changing your username, sign in with the updated username going forward.',
        'Tap Sign Out at the bottom of Profile and confirm to end your session.',
      ],
      action: { label: 'Edit Profile', route: routes.landlordProfileEdit, icon: 'create-outline' },
    },

    // Troubleshooting
    {
      id: 'landlord-tr-verification',
      category: 'troubleshooting',
      icon: 'time-outline',
      title: 'Verification Pending or Action Needed',
      summary: 'Check reviewer feedback on your verification screen.',
      steps: [
        'Open Profile > Landlord Verification to view your current status and any administrator notes.',
        'If additional info is requested, upload updated documents and resubmit.',
      ],
    },
    {
      id: 'landlord-tr-publish',
      category: 'troubleshooting',
      icon: 'eye-off-outline',
      title: 'Property Cannot Be Published or Is Hidden',
      summary: 'Ensure verification is approved and all required fields are filled.',
      steps: [
        'Confirm your landlord verification status is Approved.',
        'Check that property name, description (10+ characters), address, barangay, Dapitan map pin, photos, and contact info are all saved.',
        'Check that at least one room is marked Available and the property is not hidden by moderation.',
      ],
    },
    {
      id: 'landlord-tr-profile',
      category: 'troubleshooting',
      icon: 'at-outline',
      title: 'Username or Profile Changes Not Saving',
      summary: 'Verify username uniqueness and 11-digit phone format.',
      steps: [
        'Use 3–30 characters (letters, numbers, dots, underscores, or hyphens) for your username.',
        'If a username is already taken, choose a different one.',
        'Ensure your mobile number is 11 digits starting with 09.',
      ],
    },
    {
      id: 'landlord-tr-loading',
      category: 'troubleshooting',
      icon: 'refresh-outline',
      title: 'Photos Not Uploading or App Not Loading',
      summary: 'Check media permissions and internet connectivity.',
      steps: [
        'Grant photo library permissions when prompted.',
        'Verify your internet connection and retry the upload or screen refresh.',
      ],
    },
  ],
  stillNeedHelp: [
    {
      title: 'Verification & moderation status',
      body: 'Administrator review notes appear directly on your Landlord Verification and Property Details screens.',
    },
    {
      title: 'Tenant & billing coordination',
      body: 'For tenancy or payment clarifications, contact your tenant directly using the phone or account details in your Tenant Directory.',
    },
  ],
};
