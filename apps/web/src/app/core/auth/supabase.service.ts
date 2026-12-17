import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { injectEnvironment } from '@shared-services';

@Injectable({
  providedIn: 'root',
})
export class SupabaseService {
  private readonly environment = injectEnvironment();
  private readonly _client: SupabaseClient;

  constructor() {
    this._client = createClient(this.environment.supabaseUrl, this.environment.supabaseAnonKey, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storage: localStorage,
      },
    });
  }

  get client(): SupabaseClient {
    return this._client;
  }
}
