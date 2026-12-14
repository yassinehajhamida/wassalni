import type { Backend } from './backend';
import { demoBackend } from './demoBackend';
import { createSupabaseBackend } from './supabaseBackend';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/** Live mode as soon as Supabase keys are present in .env, demo mode otherwise. */
export const backend: Backend = url && key ? createSupabaseBackend(url, key) : demoBackend;
