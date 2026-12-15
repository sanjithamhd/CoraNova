// PREVIEW ONLY: fake configuration so citizen/ and staff/ can run without Supabase.
// These values are not real and connect to nothing. Never deploy this file.
window.CW_CONFIG = {
  SUPABASE_URL: 'https://mock-preview.invalid',
  SUPABASE_ANON_KEY: 'mock-preview-key-not-real',
  // Verification-request links and QR codes point to the preview citizen page
  CITIZEN_URL: new URL('citizen.html', location.href).href
};
