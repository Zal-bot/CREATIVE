# Project Reproduction Guide

This guide provides step-by-step instructions to recreate the Marketplace MVP
project from scratch on a local machine.

## 1. Prerequisites

Ensure you have the following installed:

- **Node.js**: v18.17.0 or later (v20 recommended)
- **npm**: v9 or later
- **Git**: For version control
- **VS Code**: Recommended IDE

## 2. Project Initialization

Initialize a new Next.js project with the following configuration:

```bash
npx create-next-app@14.0.4 marketplace --typescript --tailwind --eslint
```

During the setup prompts, select:

- **Would you like to use `src/` directory?** -> **Yes**
- **Would you like to use App Router?** -> **Yes**
- **Would you like to customize the default import alias (@/*)?** -> **Yes**
  (default is fine)

Navigate into the project directory:

```bash
cd marketplace
```

## 3. Install Dependencies

Install the required dependencies for UI, authentication, and utilities.

### Core Dependencies

```bash
npm install @supabase/supabase-js @supabase/auth-helpers-nextjs @supabase/ssr
npm install next-themes sonner lucide-react date-fns clsx class-variance-authority
npm install framer-motion react-icons recharts simplex-noise
npm install react-hook-form @hookform/resolvers zod axios
```

### UI Components (Radix UI)

```bash
npm install @radix-ui/react-checkbox @radix-ui/react-dialog @radix-ui/react-dropdown-menu
npm install @radix-ui/react-label @radix-ui/react-select @radix-ui/react-slot
npm install @radix-ui/react-switch @radix-ui/react-tabs @radix-ui/react-toast
```

### Dev Dependencies

```bash
npm install -D tailwindcss-animate tsx supabase
```

## 4. Configuration

### TypeScript Configuration (`tsconfig.json`)

Ensure your `tsconfig.json` includes the following paths and settings:

```json
{
    "compilerOptions": {
        "target": "es2015",
        "lib": ["dom", "dom.iterable", "esnext"],
        "allowJs": true,
        "skipLibCheck": true,
        "strict": true,
        "noEmit": true,
        "esModuleInterop": true,
        "module": "esnext",
        "moduleResolution": "bundler",
        "resolveJsonModule": true,
        "isolatedModules": true,
        "jsx": "preserve",
        "incremental": true,
        "plugins": [{ "name": "next" }],
        "paths": {
            "@/*": ["./src/*"]
        }
    },
    "include": [
        "next-env.d.ts",
        "**/*.ts",
        "**/*.tsx",
        ".next/types/**/*.ts",
        "src/types/**/*.d.ts"
    ],
    "exclude": ["node_modules"]
}
```

### Tailwind Configuration (`tailwind.config.cjs`)

Create or update `tailwind.config.cjs` (note the `.cjs` extension if using ES
modules in package.json, otherwise `.js`):

```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: "class",
    content: [
        "./pages/**/*.{ts,tsx}",
        "./components/**/*.{ts,tsx}",
        "./app/**/*.{ts,tsx}",
        "./src/**/*.{ts,tsx}",
    ],
    theme: {
        container: {
            center: true,
            padding: "2rem",
            screens: { "2xl": "1400px" },
        },
        extend: {
            colors: {
                border: "hsl(var(--border))",
                input: "hsl(var(--input))",
                ring: "hsl(var(--ring))",
                background: "hsl(var(--background))",
                foreground: "hsl(var(--foreground))",
                primary: {
                    DEFAULT: "hsl(var(--primary))",
                    foreground: "hsl(var(--primary-foreground))",
                    // ... add custom shades if needed
                },
                // ... add other shadcn/ui colors (secondary, destructive, muted, accent, popover, card)
            },
            borderRadius: {
                lg: "var(--radius)",
                md: "calc(var(--radius) - 2px)",
                sm: "calc(var(--radius) - 4px)",
            },
            // ... add animations (accordion, shimmer, spin-around)
        },
    },
    plugins: [require("tailwindcss-animate")],
};
```

### PostCSS Configuration (`postcss.config.cjs`)

```javascript
module.exports = {
    plugins: {
        tailwindcss: {},
        autoprefixer: {},
    },
};
```

## 5. Environment Setup

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

> **Note**: You will need to create a Supabase project to get these credentials.

## 6. Project Structure & Key Files

Organize your `src` directory as follows:

```
src/
├── app/                 # Next.js App Router pages
├── components/          # UI Components
│   └── ui/              # Reusable base components (buttons, inputs, etc.)
├── hooks/               # Custom React hooks
├── lib/                 # Library configurations
├── services/            # API services
├── types/               # TypeScript type definitions
└── utils/               # Utility functions
```

### Supabase Client (`src/utils/supabase-client.ts`)

Create the Supabase client initialization file:

```typescript
import { createClient } from "@supabase/supabase-js";
// You will need to generate database types from Supabase
// import { Database } from '@/types/database';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(
    supabaseUrl,
    supabaseAnonKey,
    {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
        },
        db: {
            schema: "public",
        },
    },
);
```

### Global Styles (`src/app/globals.css`)

Ensure your global CSS includes Tailwind directives and your custom CSS
variables (CSS variables for colors like `--background`, `--foreground`, etc.
are required for the Tailwind config to work).

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    /* ... define other variables matching tailwind.config.js */
}

.dark {
    --background: 222.2 84% 4.9%;
    --foreground: 210 40% 98%;
    /* ... define dark mode variables */
}
```

## 7. Running the Project

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

## 8. Additional Setup

- **Database Types**: Run
  `npx supabase gen types typescript --project-id <project-id> > src/types/database.ts`
  to generate types.
- **Linting**: Run `npm run lint` to check for code quality issues.
