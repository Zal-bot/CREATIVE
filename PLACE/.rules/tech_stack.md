Okay, generating the fifth file: tech_stack.md.

This file outlines the technologies, tools, and services chosen for building the Creative/Connect Marketplace MVP v1.2.1. It explains the purpose of each component in the stack, designed for clarity and context for an LLM or human reader.

# Creative/Connect Marketplace - Tech Stack (MVP v1.2.1)

This document details the technology stack selected for building the Creative/Connect Marketplace MVP (Version 1.2.1). The choices prioritize rapid development, scalability, developer experience, and leveraging managed services.

**Version:** 1.2.1

---

## 1. Frontend Technologies

*(Responsible for the user interface and client-side interactions)*

*   **Framework/Library: React (v18+)**
    *   **Purpose:** A popular and powerful JavaScript library for building dynamic and component-based user interfaces. Enables reusable UI elements and efficient state management.
    *   **Why:** Large community support, rich ecosystem, component model promotes modularity, widely understood by developers.
*   **Build Tool/Dev Server: Vite**
    *   **Purpose:** Provides extremely fast Hot Module Replacement (HMR) for rapid development feedback and optimized production builds.
    *   **Why:** Significantly faster development server start-up and update times compared to older bundlers like Webpack, leading to increased developer productivity. Offers optimized builds out-of-the-box.
*   **Language: TypeScript**
    *   **Purpose:** A superset of JavaScript that adds static typing. Helps catch errors during development, improves code readability, and enhances maintainability, especially in larger projects.
    *   **Why:** Type safety reduces runtime errors, improves code completion and refactoring in IDEs, makes collaboration easier.
*   **Styling: Tailwind CSS (v3+)**
    *   **Purpose:** A utility-first CSS framework allowing developers to build custom designs directly in the HTML markup using predefined utility classes.
    *   **Why:** Rapid UI development, enforces consistency, avoids large CSS bundles (via purging unused styles), highly customizable, reduces the need for writing custom CSS.
*   **State Management:**
    *   **Local State:** React's built-in hooks (`useState`, `useReducer`).
    *   **Global State:** React Context API (for shared state like authentication status, user role, possibly notifications).
    *   **Server Cache/Data Fetching:** Direct use of the Supabase JS client or potentially lightweight libraries like SWR/React Query if complex caching/refetching is needed later (but starting simpler with Supabase client direct calls).
    *   **Why:** Start with built-in React features for simplicity. Context API is suitable for low-frequency global state updates like auth. Supabase client handles data fetching and real-time subscriptions directly.
*   **Routing: React Router (v6+)**
    *   **Purpose:** Handles client-side navigation and renders different components based on the URL path.
    *   **Why:** Standard library for routing in React applications, provides declarative routing, nested routes, and layout capabilities.
*   **HTTP Client: Fetch API / Axios**
    *   **Purpose:** Making asynchronous requests from the frontend to the backend API (Supabase Edge Functions). Native Fetch API is built-in; Axios is a popular alternative providing additional features like interceptors.
    *   **Why:** Standard browser API (Fetch) or well-established library (Axios) for handling HTTP communication. Choice depends on specific needs like request/response interception.
*   **Component Libraries (Optional):**
    *   **Headless UI / Radix UI:** For accessible, unstyled base components (modals, dropdowns, etc.) to be styled with Tailwind CSS.
    *   **Why:** Provides accessibility and behavior logic out-of-the-box, reducing development time for common UI patterns while allowing full styling control with Tailwind.

---

## 2. Backend Technologies

*(Responsible for business logic, data storage, API serving)*

*   **Platform: Supabase (Cloud Hosted)**
    *   **Purpose:** An open-source Firebase alternative providing a suite of backend services built around PostgreSQL. Acts as the core Backend-as-a-Service (BaaS).
    *   **Why:** Integrates Database, Authentication, Edge Functions, Realtime subscriptions, and Storage into a single platform, simplifying infrastructure management and accelerating development. Generous free tier suitable for MVP.
*   **Database: PostgreSQL (Managed by Supabase)**
    *   **Purpose:** The primary relational database for storing all application data (users, jobs, applications, chats, payments, notifications).
    *   **Why:** Powerful, reliable, feature-rich open-source SQL database. Supabase provides managed hosting, backups, and easy integration. Row-Level Security (RLS) is a key feature for multi-tenant authorization.
*   **Serverless Functions: Supabase Edge Functions**
    *   **Purpose:** Execute backend logic (API endpoints, payment processing, notification triggers) in response to HTTP requests. Written in TypeScript/JavaScript and run on Deno.
    *   **Why:** Serverless architecture scales automatically, functions execute geographically close to users for low latency, integrates seamlessly with Supabase database and auth, TypeScript support enhances code quality.
*   **Runtime (Edge Functions): Deno**
    *   **Purpose:** A modern, secure runtime for JavaScript and TypeScript, used by Supabase Edge Functions.
    *   **Why:** Chosen by Supabase, offers built-in TypeScript support, security focus, and web-standard APIs.
*   **Authentication: Supabase Auth**
    *   **Purpose:** Handles user sign-up, login, password reset, session management (JWTs), and third-party logins (if added later). Integrates directly with the database and RLS.
    *   **Why:** Secure, managed authentication solution tightly integrated with the Supabase ecosystem. Simplifies user management.
*   **Real-time Functionality: Supabase Realtime**
    *   **Purpose:** Enables real-time features like live chat by broadcasting database changes to connected clients via WebSockets.
    *   **Why:** Built into Supabase, easy to subscribe to database changes from the frontend, suitable for features requiring instant updates.
*   **File Storage: Supabase Storage**
    *   **Purpose:** Stores user-uploaded files like profile pictures and chat attachments. Provides CDN delivery.
    *   **Why:** Integrated file storage solution with configurable access policies (security rules, MIME type restrictions, size limits), simplifying file management.
*   **Validation Library: Zod**
    *   **Purpose:** Used within Edge Functions to validate incoming API request data (bodies, query parameters) against predefined schemas. Ensures data integrity and type safety.
    *   **Why:** Popular, powerful, and TypeScript-first schema declaration and validation library. Makes error handling cleaner.

---

## 3. Third-Party Services

*   **Payment Gateway: Razorpay**
    *   **Purpose:** Handles processing of payments (INR) from Creators. Provides APIs for order creation, checkout widgets, payment verification, and webhooks.
    *   **Why:** Popular payment gateway in India, offers comprehensive APIs, handles PCI compliance for payment details, suitable for the target currency (INR).
*   **Email Service Provider (ESP): TBD (e.g., Resend, SendGrid, Mailgun)**
    *   **Purpose:** Sends transactional emails (e.g., welcome email, notifications for messages, assignments, payments). Triggered from Supabase Edge Functions.
    *   **Why:** Dedicated email services provide better deliverability, tracking, and template management than sending directly from server code. A specific provider needs to be chosen and configured.

---

## 4. Development & Operations Tools

*   **Version Control: Git**
    *   **Purpose:** Tracking changes to the codebase, enabling collaboration, branching, and merging.
    *   **Why:** Industry standard for version control.
*   **Code Repository: GitHub / GitLab** (or similar)
    *   **Purpose:** Hosting the Git repository, facilitating code reviews (Pull Requests), issue tracking, and CI/CD integration.
    *   **Why:** Standard platforms for collaborative software development.
*   **Infrastructure Management: Supabase CLI**
    *   **Purpose:** Managing the Supabase project locally, developing Edge Functions, managing database migrations, deploying changes.
    *   **Why:** Official tool for interacting with Supabase projects from the command line. Essential for local development and deployment workflows.
*   **Package Manager: npm / yarn / pnpm**
    *   **Purpose:** Managing frontend (and potentially backend function) dependencies (libraries, frameworks).
    *   **Why:** Standard tools within the Node.js/JavaScript ecosystem.
*   **CI/CD: GitHub Actions / GitLab CI / Supabase GitHub Integration**
    *   **Purpose:** Automating testing, linting, building, and deployment processes whenever code changes are pushed or merged.
    *   **Why:** Ensures code quality, reduces manual deployment errors, speeds up delivery cycles.
*   **IDE (Developer Choice, with AI assistance recommended):**
    *   **VS Code + Supabase Extension / Cursor / etc.**
    *   **Purpose:** Writing, debugging, and managing code. AI-assisted IDEs can significantly speed up development based on provided context (like these documents).
    *   **Why:** Developer preference, but tools with strong TypeScript support and potential AI integration are beneficial.

---

## 5. Conclusion

The selected tech stack for Creative/Connect Marketplace MVP v1.2.1 leverages **React with Vite and Tailwind CSS** for a modern, fast frontend, and **Supabase** as a comprehensive backend platform. This combination allows for rapid development by handling core backend infrastructure (database, auth, functions, storage, realtime) as managed services. **TypeScript** provides type safety across the stack, **Zod** ensures data validation, and **Razorpay** integrates secure payments. This stack is well-suited to meet the MVP goals efficiently while providing a solid foundation for future scaling.


This tech_stack.md file clearly lists and explains the chosen technologies for the LLM and other stakeholders.

Next, I will generate the frontend_guidelines.md file. Shall I proceed?