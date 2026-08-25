// API client for the stay and eat host app.
//
// There is no bundled data of any kind: every list, label and figure comes
// from the database via the API. Failures surface as an ApiError so the UI can
// say what went wrong instead of showing invented numbers.

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api/v1';
const TOKEN_KEY = 'se_token';
const USER_KEY = 'se_user';

// ── Session ──────────────────────────────────────────────────────────────────

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

export function setSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Back-compat with the older helper names.
export const setToken = (t) => setSession(t, null);
export const clearToken = clearSession;

export class ApiError extends Error {
  constructor(message, { fields = {}, status = 0, code = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.fields = fields;
    this.status = status;
    this.code = code;
  }
}

function authHeaders() {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function apiFetch(path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: { ...authHeaders(), ...(options.headers || {}) },
    });
  } catch {
    throw new ApiError("We can't reach the stay and eat API right now.", { code: 'network' });
  }

  if (res.status === 204) return null;

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    if (res.status === 401 && getToken() && path !== '/auth/login') clearSession();
    throw new ApiError(data?.error || `Something went wrong (HTTP ${res.status}).`, {
      fields: data?.fields || {},
      status: res.status,
      code: data?.code || null,
    });
  }

  return data;
}

function unwrap(data, key) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data[key])) return data[key];
  return [];
}

function qs(params = {}) {
  const clean = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return clean.length ? `?${new URLSearchParams(clean).toString()}` : '';
}

// ── Configuration ────────────────────────────────────────────────────────────

/** Everything the UI used to hard-code. Fetched once at boot. */
export async function getConfig() {
  const data = await apiFetch('/config');
  return data.config || {};
}

// ── Auth ─────────────────────────────────────────────────────────────────────

export async function login(email, password) {
  const data = await apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setSession(data.token, data.user);
  return data;
}

export async function signup({ name, email, password }) {
  const data = await apiFetch('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ name, email, password, role: 'host' }),
  });
  setSession(data.token, data.user);
  return data;
}

export async function fetchMe() {
  const data = await apiFetch('/auth/me');
  return data.user;
}

// ── Catalog ──────────────────────────────────────────────────────────────────

export async function getCategories() {
  const data = await apiFetch('/categories');
  return (Array.isArray(data) ? data : data.categories) ?? [];
}

// ── Dashboard ────────────────────────────────────────────────────────────────

export async function getHostAnalytics() {
  return apiFetch('/host/analytics');
}

export async function getHostQualityChecks() {
  return unwrap(await apiFetch('/host/quality-checks'), 'quality_checks');
}

export async function getQualityCheck(id) {
  const data = await apiFetch(`/host/quality-checks/${id}`);
  return data.quality_check ?? data;
}

// ── Listings ─────────────────────────────────────────────────────────────────

export async function getHostListings() {
  return unwrap(await apiFetch('/host/listings'), 'listings');
}

/** Listings page — strict, so real errors are visible. */
export async function fetchListings(params = {}) {
  const data = await apiFetch(`/host/listings${qs(params)}`);
  return { listings: data.listings || [], counts: data.counts || {} };
}

export async function createListing(payload) {
  const data = await apiFetch('/host/listings', { method: 'POST', body: JSON.stringify(payload) });
  return data.listing ?? data.property ?? data;
}

export async function updateListing(id, payload) {
  const data = await apiFetch(`/host/listings/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
  return data.listing;
}

export async function deleteListing(id) {
  await apiFetch(`/host/listings/${id}`, { method: 'DELETE' });
}

export async function activateListing(id) {
  const data = await apiFetch(`/host/listings/${id}/activate`, { method: 'POST' });
  return data.listing;
}

export async function pauseListing(id) {
  const data = await apiFetch(`/host/listings/${id}/pause`, { method: 'POST' });
  return data.listing;
}

// ── Earnings ─────────────────────────────────────────────────────────────────

/**
 * Earnings for a range: 3d | 1w | 3m | 6m | 1y | 5y | all.
 *
 * The server buckets the chart to suit the range (days, months or years) and
 * filters the summary, payouts and per-listing rows to the same window, so the
 * whole page reflects one period rather than a chart over one and totals over
 * another.
 */
export async function fetchEarnings(range = '6m') {
  const qs = range ? `?range=${encodeURIComponent(range)}` : '';
  return apiFetch(`/host/earnings${qs}`);
}

// ── Bookings ─────────────────────────────────────────────────────────────────

export async function fetchHostBookings(params = {}) {
  const data = await apiFetch(`/host/bookings${qs(params)}`);
  return { bookings: data.bookings || [], counts: data.counts || {} };
}

export async function confirmBooking(id) {
  const data = await apiFetch(`/host/bookings/${id}/confirm`, { method: 'PATCH' });
  return data.booking;
}

export async function declineBooking(id) {
  const data = await apiFetch(`/host/bookings/${id}/decline`, { method: 'PATCH' });
  return data.booking;
}

// ── Reviews ──────────────────────────────────────────────────────────────────

export async function fetchHostReviews(params = {}) {
  const data = await apiFetch(`/host/reviews${qs(params)}`);
  return { reviews: data.reviews || [], summary: data.summary || {}, meta: data.meta || {} };
}

export async function replyToReview(id, body) {
  const data = await apiFetch(`/host/reviews/${id}/reply`, {
    method: 'PUT',
    body: JSON.stringify({ body }),
  });
  return data.review;
}

export async function deleteReviewReply(id) {
  const data = await apiFetch(`/host/reviews/${id}/reply`, { method: 'DELETE' });
  return data.review;
}

// ── Inbox ────────────────────────────────────────────────────────────────────

export async function fetchMessages(box = 'inbox') {
  const data = await apiFetch(`/messages${qs({ box })}`);
  return { messages: data.messages || [], unreadCount: data.unread_count || 0 };
}

export async function readMessage(id) {
  const data = await apiFetch(`/messages/${id}`);
  return data.message;
}

export async function replyToMessage({ recipient_id, property_id, subject, body }) {
  const data = await apiFetch('/messages', {
    method: 'POST',
    body: JSON.stringify({ recipient_id, property_id, subject, body }),
  });
  return data.message;
}

// ── Amenities / images ───────────────────────────────────────────────────────

export async function getAmenities() {
  const data = await apiFetch('/amenities');
  return (data.data || []).map((a) => ({ id: a.id, ...a.attributes }));
}

/**
 * Upload an image to R2 and return its public URL.
 *
 * The API hands back a short-lived presigned PUT and the browser sends the
 * bytes straight to R2, so image data never passes through Rails. The storage
 * key is chosen server-side from the signed-in host, so `filename` only
 * decides the extension.
 *
 * Works before a property exists, which is what the new-listing form needs:
 * photos are uploaded first, then their URLs are submitted with the listing.
 */
export async function uploadImage(file, purpose = 'property') {
  if (!file) throw new ApiError('Choose an image first.');
  if (!/^image\/(jpeg|jpg|png|webp|avif)$/i.test(file.type)) {
    throw new ApiError(`${file.name} is not a JPEG, PNG, WebP or AVIF image.`);
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new ApiError(`${file.name} is over 10 MB. Try a smaller one.`);
  }

  const { upload_url: uploadUrl, public_url: publicUrl } = await apiFetch('/uploads/presign', {
    method: 'POST',
    body: JSON.stringify({ filename: file.name, content_type: file.type, purpose }),
  });

  let put;
  try {
    put = await fetch(uploadUrl, {
      method: 'PUT',
      // No auth header: the signature is in the URL and an extra header
      // would invalidate the presigned request.
      headers: { 'Content-Type': file.type },
      body: file,
    });
  } catch {
    throw new ApiError("The upload didn't reach storage. Check your connection and try again.", { code: 'network' });
  }
  if (!put.ok) throw new ApiError(`Storage rejected ${file.name} (${put.status}).`);

  return publicUrl;
}

export async function uploadPropertyImage(propertyId, file) {
  const token = getToken();
  const body = new FormData();
  body.append('file', file);

  const res = await fetch(`${BASE_URL}/host/properties/${propertyId}/images/upload`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new ApiError(err.error || `HTTP ${res.status}`, { status: res.status });
  }
  const data = await res.json();
  return { id: data.data?.id, ...(data.data?.attributes || {}) };
}
