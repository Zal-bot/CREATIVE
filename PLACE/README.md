# Marketplace MVP

A modern marketplace built with Next.js and Supabase, featuring a serverless architecture and real-time capabilities.

## Tech Stack

- **Frontend**: Next.js 14 with App Router
- **Styling**: Tailwind CSS
- **Backend**: Supabase (Database, Auth, Storage)
- **API**: Supabase Edge Functions
- **Authentication**: Supabase Auth

## Getting Started

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env.local` file with your Supabase credentials:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

## Project Structure

```
src/
├── app/                 # Next.js app router pages
├── components/          # Reusable UI components
├── hooks/              # Custom React hooks
├── services/           # API and service integrations
├── supabase/
│   └── functions/      # Supabase Edge Functions
└── utils/              # Utility functions and helpers
```

## Features

- Modern UI components
- Serverless architecture
- Real-time updates
- Secure authentication
- Edge Functions for API endpoints

## Development

- Run tests: `npm test`
- Build for production: `npm run build`
- Start production server: `npm start`

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Create a new Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details. 