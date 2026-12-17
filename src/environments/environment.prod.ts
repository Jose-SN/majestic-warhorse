import { Environment } from './environment.model';

export const environment: Environment = {
  production: true,
  appVersion: '1.0.0',
  client_id: 'majestic-warhorse',
  appUrl: 'https://learning.petaxai.com',
  // iamApi: 'https://iam-production-e81f.up.railway.app/auth/api/',
  iamApi: 'https://iam-production-fda019f8.up.railway.app/auth/api/',
  majesticWarhorseApi: 'https://majestic-warhorse-backend-production.up.railway.app/',
  supabaseUrl: 'https://umskkgoddrmdqvvaiezu.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVtc2trZ29kZHJtZHF2dmFpZXp1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAwNjg0NDMsImV4cCI6MjA5NTY0NDQ0M30.LlpGAktLK6nS7xjIWFNSMnuMq3VK6Qc2B2y8xwh9nVI',
};
