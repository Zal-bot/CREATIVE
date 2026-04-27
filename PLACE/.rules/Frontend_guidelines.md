Okay, regenerating the complete frontend_guidelines.md file (version 1.2.1) incorporating the refinements regarding project structure and component libraries.

# Creative/Connect Marketplace - Frontend Guidelines (MVP v1.2.1)

This document outlines the guidelines, conventions, and best practices for developing the frontend application of the Creative/Connect Marketplace (MVP v1.2.1). Adhering to these guidelines ensures consistency, maintainability, performance, and a better developer experience.

**Version:** 1.2.1

**Target Audience:** Frontend Developers, Full-Stack Developers working on UI, Code Reviewers.

**Assumes Technology Stack:** React (v18+), Vite, TypeScript, Tailwind CSS, React Router (v6+), Supabase JS SDK, Fetch API/Axios.

---

## 1. Frontend Architecture & Structure

### 1.1 Project Structure (Recommended for MVP)

For the MVP, we recommend organizing the `src` directory using a standard structure separating concerns like pages, reusable components, services, hooks, contexts, types, and utilities. This provides clarity for smaller to medium projects.


/frontend
├── public/ # Static assets
├── src/
│ ├── App.tsx # Main application component (routing setup)
│ ├── main.tsx # Application entry point (renders App)
│ ├── index.css # Global styles (Tailwind imports)
│ │
│ ├── assets/ # Local images, icons, fonts used in components
│ ├── components/ # Reusable UI components
│ │ ├── common/ # General purpose (Button, Modal, Input, Spinner, etc.)
│ │ ├── layout/ # Main layout components (Navbar, Sidebar, Footer, PageWrapper)
│ │ └── ui/ # More specific shared UI elements (JobCard, UserAvatar, NotificationItem)
│ │
│ ├── contexts/ # React Context providers (AuthContext, NotificationContext)
│ ├── hooks/ # Custom React hooks (useAuth, useClickOutside, useNotifications)
│ ├── lib/ # Third-party library initializations, helpers (supabaseClient.ts, axiosInstance.ts - if used)
│ ├── pages/ # Top-level route components (rendered by React Router)
│ │ ├── LoginPage.tsx
│ │ ├── SignupPage.tsx
│ │ ├── DashboardPage.tsx # (May redirect based on role)
│ │ ├── JobFeedPage.tsx # (Connector's view)
│ │ ├── MyJobsPage.tsx # (Creator's view)
│ │ ├── JobDetailPage.tsx # (Handles both Creator/Connector views based on context)
│ │ ├── PostJobPage.tsx # (Creator's view)
│ │ ├── ApplicationsPage.tsx # (Connector's view - lists their apps)
│ │ ├── ApplicantsPage.tsx # (Creator's view - lists applicants for a specific job)
│ │ ├── ChatListPage.tsx
│ │ ├── ChatPage.tsx # (Specific chat instance)
│ │ ├── ProfilePage.tsx
│ │ ├── SettingsPage.tsx
│ │ ├── NotificationsPage.tsx
│ │ ├── AdminUsersPage.tsx
│ │ ├── AdminJobsPage.tsx
│ │ └── NotFoundPage.tsx
│ │
│ ├── services/ # API call functions (wrappers around fetch/axios/Supabase client)
│ │ ├── auth.ts
│ │ ├── jobs.ts
│ │ ├── applications.ts
│ │ ├── profile.ts
│ │ ├── chat.ts
│ │ ├── payments.ts
│ │ ├── notifications.ts
│ │ └── admin.ts
│ │
│ ├── styles/ # Global styles, base configurations (if needed beyond index.css)
│ ├── types/ # Shared TypeScript type definitions (interfaces, enums)
│ │ ├── index.ts # Barrel file for exporting types
│ │ └── api.types.ts # Types related to API payloads/responses
│ │ └── data.types.ts # Types related to core data models (Job, User, etc.)
│ │
│ └── utils/ # General utility functions (date formatting, validation helpers)
│
├── tailwind.config.js # Tailwind configuration
├── postcss.config.js # PostCSS configuration
├── tsconfig.json # TypeScript configuration
├── vite.config.ts # Vite configuration
├── package.json
└── README.md

**Note on Feature Slicing:** While the above structure is recommended for MVP, a "feature slicing" approach (using `/features/<feature_name>/components`, `/features/<feature_name>/hooks`, etc.) is a valid alternative, especially if the application grows significantly larger. Consider refactoring towards feature slicing later if needed.

### 1.2 Core Principles

*   **Modularity:** Keep components small, focused, and reusable. Aim for single responsibility.
*   **Declarative:** Leverage React's declarative nature. Avoid direct DOM manipulation.
*   **Type Safety:** Utilize TypeScript extensively for props, state, API responses, and function signatures. Use `interface` or `type` for defining shapes. Avoid `any` where possible.
*   **Readability:** Write clean, well-commented code. Use meaningful variable and function names.

---

## 2. Design Principles & UX

*   **Clarity & Simplicity:** Prioritize clear information hierarchy and straightforward user flows. Avoid clutter.
*   **Role-Specific Experience:** Tailor dashboards, navigation, and available actions based on the logged-in user's role (Creator, Connector, Admin).
*   **Consistency:** Use consistent UI patterns for forms, lists, cards, modals, buttons, and feedback messages across the application. Leverage shared components (`/components/common`).
*   **Feedback:** Provide immediate visual feedback for user actions (loading states, success confirmations, validation errors, network issues). Use spinners, toasts/snackbars, and inline error messages appropriately.
*   **Responsiveness:** Implement a responsive design using Tailwind's utilities (`sm:`, `md:`, `lg:`) to ensure usability across devices. Test on common screen sizes.
*   **Accessibility (WCAG AA Baseline):**
    *   Use semantic HTML elements (`<nav>`, `<main>`, `<button>`, etc.).
    *   Ensure sufficient color contrast (use accessibility checking tools).
    *   Provide `alt` text for meaningful images.
    *   Implement keyboard navigation and visible focus states (`focus-visible:`).
    *   Use `aria-` attributes where necessary, especially for custom components or dynamic content changes.

---

## 3. Styling & Theming

*   **Framework:** Use **Tailwind CSS** exclusively for styling. Avoid writing separate `.css` or `.module.css` files unless absolutely necessary for complex, non-utility scenarios (e.g., complex animations).
*   **Utility-First:** Apply styles directly in the JSX using Tailwind classes (`className="p-4 bg-blue-500 text-white"`).
*   **Configuration (`tailwind.config.js`):**
    *   Define the application's color palette (primary, secondary, grayscale, error, success, background, surface, text colors) under `theme.extend.colors`. Use descriptive names (e.g., `primary`, `destructive`, `subtle`).
    *   Define base font family (e.g., Inter) and fallbacks under `theme.extend.fontFamily`.
    *   Customize spacing, border-radius, or other theme values *only* if necessary; prefer Tailwind defaults for consistency.
    *   Ensure production builds remove unused CSS classes by configuring the `content` array correctly to scan all relevant `tsx`, `jsx`, `html` files.
    *   Add official Tailwind plugins (e.g., `@tailwindcss/forms`) as needed.
*   **Component Styling:** Define component styles within the component file itself using Tailwind classes. For complex variants or conditional classes, use helper libraries like `clsx` or `tailwind-merge`.
*   **Dark Mode (Out of Scope for MVP):** No implementation required for v1.2.1.

---

## 4. Component Design

*   **Small & Reusable:** Break down UI into small, single-purpose components.
*   **Props:** Use TypeScript interfaces to define component props clearly. Pass data down via props. Avoid excessive prop drilling (consider Context or state management solutions).
*   **Composition:** Build complex UI by composing smaller components together.
*   **Naming:** Use clear, descriptive names for components (e.g., `JobApplicationCard`, `UserProfileForm`). Follow PascalCase.
*   **Common Components:** Create and use shared components (`/components/common`) for elements like Buttons, Inputs, Modals, Loaders to ensure consistency.
*   **UI Component Libraries (Optional/Evaluate):**
    *   For complex interactive elements requiring significant accessibility handling (e.g., modals, dropdowns, dialogs, tabs), evaluate if a *headless* UI library (like **Headless UI** or **Radix UI**) would provide significant value *over custom implementations* for the MVP.
    *   These libraries handle behavior and accessibility, letting you style fully with Tailwind.
    *   **Decision:** If adopted, choose *one* library and use it consistently. For MVP v1.2.1, prioritize building with basic components first and introduce such a library only if complexity clearly warrants the added dependency.

---

## 5. State Management

*   **Local Component State:** Use `useState` for simple state confined to a single component (e.g., form input values, modal open/close status). Use `useReducer` for more complex component state logic.
*   **Global State (React Context):**
    *   `AuthContext`: Manage authentication status, current user object (from Supabase), and user role. Provide functions for login/logout.
    *   `NotificationContext` (Optional): Manage fetching/displaying unread notification count globally.
    *   Avoid overusing Context for frequently changing data; prefer server cache solutions if applicable.
*   **Server State / Data Fetching:**
    *   Use the initialized **Supabase JavaScript Client** (`@supabase/supabase-js`) directly within custom hooks (e.g., `useJobs`, `useChatMessages`) or service files (`/services`) to fetch data, subscribe to real-time updates, and call Edge Functions (`supabase.functions.invoke`).
    *   Handle loading and error states explicitly during data fetching within the hooks or components consuming them.
    *   **No complex server state caching library (like React Query/SWR) required for MVP v1.2.1.** Rely on direct fetching and Supabase real-time subscriptions.

---

## 6. Routing & Navigation

*   **Library:** Use **React Router v6**.
*   **Route Definitions:** Define routes centrally, likely within `App.tsx`, mapping URL paths to specific page components (`/pages/*`). Use nested routes where appropriate for layouts.
*   **Protected Routes:** Implement wrapper components or logic (e.g., `<ProtectedRoute role="Creator">...`) using `AuthContext` to guard routes based on authentication status and user role. Redirect unauthenticated users to `/login`. Redirect users attempting to access pages not matching their role to an "Access Denied" page or their dashboard.
*   **Navigation:** Implement primary navigation using shared layout components (`/components/layout`) that display appropriate links based on user role. Use React Router's `<Link>` or `useNavigate` hook for internal navigation.
*   **Not Found:** Implement a 404 Not Found page (`/pages/NotFoundPage.tsx`) for undefined routes.

---

## 7. Forms & Validation

*   **Controlled Components:** Use controlled components for form inputs (state managed by React).
*   **Validation:**
    *   Implement client-side validation for immediate user feedback (e.g., required fields, email format, password strength, number ranges). Libraries like `react-hook-form` combined with **Zod** schemas (using `@hookform/resolvers/zod`) are **highly recommended** to simplify form state management, validation, and error handling.
    *   Display clear, inline error messages next to invalid fields, potentially using `aria-describedby`. Highlight fields with errors.
*   **Submission:** Disable submit buttons during form submission to prevent duplicates. Show loading indicators. Handle API success/error responses gracefully, displaying relevant feedback to the user. Remember that backend validation (Zod in Edge Functions) is the ultimate source of truth.

---

## 8. Interacting with Backend API

*   **Supabase Client:** Use the imported singleton Supabase JS client (`/lib/supabaseClient.ts`) for:
    *   Authentication (`supabase.auth.signInWithPassword`, etc.).
    *   Direct database operations subject to RLS (`supabase.from('...').select()`, etc.).
    *   Storage operations (`supabase.storage.from('...').upload()`, etc.).
    *   Realtime subscriptions (`supabase.channel('...').on(...).subscribe()`).
*   **Edge Functions:** Use `supabase.functions.invoke('<function-name>', { body: {...} })` for calling custom backend endpoints defined in `api_endpoints.md`.
*   **Service Layer (`/services`):** Encapsulate all backend interactions within functions in this directory (e.g., `fetchJobById(jobId)`, `createJob(jobData)`, `verifyPayment(payload)`). Components and hooks should call these service functions.
*   **Type Safety:** Use shared TypeScript types (`/types`) for API request payloads and response data defined in service functions.
*   **Error Handling:** Service functions should handle potential API errors (network, 4xx, 5xx) and ideally return a consistent structure (e.g., `{ data: T | null, error: ApiError | null }`). Components consuming these services *must* check for and handle the `error` state appropriately (e.g., display error messages).
*   **Loading States:** Components initiating API calls via service functions must manage and display loading states (e.g., using spinners, disabling buttons).

---

## 9. TypeScript Usage

*   **Strict Mode:** Enable strict mode (`"strict": true`) in `tsconfig.json`.
*   **Typing:** Type all props, state, function arguments, and return values. Use interfaces (`interface`) or type aliases (`type`) consistently. Utilize utility types (`Partial`, `Omit`, etc.) where appropriate.
*   **Shared Types (`/types`):** Define types for core data models (Job, User, Application, Payment, Notification etc.) and API structures in this shared location. Keep frontend types synchronized with backend expectations (database schema, API responses).
*   **Avoid `any`:** Minimize the use of the `any` type. Use `unknown` or define specific types instead.

---

## 10. Performance Considerations

*   **Code Splitting:** Leverage Vite's automatic code splitting for routes/dynamic imports. Use `React.lazy()` for page components in route definitions, wrapped with `<React.Suspense>` providing a loading fallback.
*   **Memoization:** Use `React.memo` for components prone to unnecessary re-renders due to parent updates when their own props haven't changed. Use `useMemo` and `useCallback` judiciously to memoize expensive calculations or stabilize function/object references passed to memoized children. Avoid premature optimization.
*   **Optimize Lists:** Use unique and stable `key` props (e.g., item IDs) when rendering lists.
*   **Bundle Size:** Ensure Tailwind CSS purging is enabled and configured correctly for production builds. Optimize images (use appropriate formats like WebP, resize). Be mindful of large third-party library imports.
*   **List Virtualization (Future):** Consider only if performance profiling reveals issues with very long lists (e.g., 1000+ chat messages). Not expected for MVP.

---

## 11. Testing (Recommended Approach for Stability)

*   **Unit Tests:** Use **Vitest** (Vite's integrated test runner) + **React Testing Library** to test individual components (especially common/reusable ones) and utility functions/hooks in isolation. Mock Supabase client calls and API service functions. Focus on verifying rendering based on props and basic interactions/state changes.
*   **Integration Tests (Optional but Valuable):** Use React Testing Library to test interactions between several components within a feature or page (e.g., filling a form, submitting, and verifying the UI updates based on a mocked successful API response).
*   **End-to-End Tests (Future):** Consider tools like Cypress or Playwright later to test full user flows across the frontend and backend in a deployed environment.

---

## 12. Code Quality & Conventions

*   **Linting:** Configure and use **ESLint** with recommended React/TypeScript plugins (`eslint-plugin-react`, `eslint-plugin-react-hooks`, `@typescript-eslint/eslint-plugin`, `eslint-plugin-jsx-a11y`). Enforce rules strictly.
*   **Formatting:** Configure and use **Prettier** for automatic, consistent code formatting.
*   **Git Hooks:** Use tools like **Husky** and **lint-staged** to automatically run linting and formatting checks on staged files before committing.
*   **Comments:** Write clear comments for complex logic, non-obvious code, or `// TODO:` markers explaining pending work or rationale.
*   **Naming Conventions:** Use standard JavaScript/React naming conventions (PascalCase for components/types/enums, camelCase for variables/functions). Be descriptive.
*   **Environment Variables:** Access Supabase URL/Anon Key via Vite's environment variables (`import.meta.env.VITE_SUPABASE_URL`). Do not hardcode secrets.

---

By following these guidelines, the frontend development process for Creative/Connect Marketplace will be more organized, consistent, and result in a higher-quality, maintainable application.
IGNORE_WHEN_COPYING_START
content_copy
download
Use code with caution.
IGNORE_WHEN_COPYING_END

This regenerated file incorporates the feedback, providing clearer guidance on the recommended project structure for the MVP and a more nuanced stance on optional UI libraries.
