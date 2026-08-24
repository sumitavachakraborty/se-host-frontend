// NewListing — "Host a place" form.
// Multi-field: name, location, description, property type chips, price,
// bedrooms/beds/baths counters, and photo uploads.
// On submit: POST /host/listings. On success: navigate to /.

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import PhotoUploader from '../components/PhotoUploader.jsx';
import Banner from '../components/Banner.jsx';
import RequireHost from '../components/RequireHost.jsx';
import { createListing, getCategories, ApiError } from '../lib/api.js';

function Counter({ label, value, onChange }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <label style={{ fontFamily: 'var(--f-mono)', textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: 11, color: 'var(--c-slate)' }}>
        {label}
      </label>
      <div className="counter">
        <button
          type="button"
          className="counter-btn"
          onClick={() => onChange(Math.max(0, value - 1))}
          aria-label={`Decrease ${label}`}
        >
          −
        </button>
        <span className="counter-val">{value}</span>
        <button
          type="button"
          className="counter-btn"
          onClick={() => onChange(value + 1)}
          aria-label={`Increase ${label}`}
        >
          +
        </button>
      </div>
    </div>
  );
}

function NewListingInner() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    name: '',
    place: '',
    description: '',
    category: '',
    price: '',
    bedrooms: 1,
    beds: 1,
    baths: 1,
    photos: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  function setField(key, val) {
    setForm((f) => ({ ...f, [key]: val }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.name.trim()) { setError('Listing name is required.'); return; }
    if (!form.place.trim()) { setError('Location is required.'); return; }
    if (!form.price || isNaN(Number(form.price)) || Number(form.price) <= 0) {
      setError('Enter a valid price per night.'); return;
    }

    setLoading(true);
    try {
      const payload = {
        name: form.name.trim(),
        place: form.place.trim(),
        description: form.description.trim(),
        category: form.category || null,
        price: Number(form.price),
        base_price: Number(form.price),
        bedrooms: form.bedrooms,
        beds: form.beds,
        baths: form.baths,
        max_guests: Math.max(1, form.beds * 2),
        photos: form.photos,
      };
      await createListing(payload);
      navigate('/listings');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'network') {
        setError("We can't reach the stay and eat API — your listing wasn't saved. Check the connection and try again.");
      } else {
        setError(err.message || 'Failed to publish listing. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app fade-in" style={{ minHeight: '100vh' }}>
      <div style={{ maxWidth: 680, margin: '0 auto', padding: '48px 24px 80px' }}>
        {/* Back */}
        <button
          type="button"
          className="btn-secondary"
          onClick={() => navigate('/')}
          style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 32 }}
        >
          <Icon.ArrowLeft size={14} /> Back to dashboard
        </button>

        {/* Heading */}
        <div className="mono" style={{ marginBottom: 12 }}>New listing</div>
        <h1 className="display" style={{ fontSize: 'clamp(32px, 8vw, 52px)', lineHeight: 1, margin: '0 0 8px', letterSpacing: '-0.03em' }}>
          Host a place.
        </h1>
        <p style={{ fontSize: 16, color: 'var(--c-slate)', margin: '0 0 40px', lineHeight: 1.5 }}>
          Add your property details and publish when ready.
        </p>

        {error && (
          <Banner tone="error" title="Couldn't publish that" onDismiss={() => setError('')}>
            {error}
          </Banner>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 28 }}>
          {/* Name */}
          <div className="form-field">
            <label>Listing name</label>
            <input
              className="form-input"
              type="text"
              placeholder="e.g. A-Frame Pinewood Cabin"
              value={form.name}
              onChange={(e) => setField('name', e.target.value)}
              required
            />
          </div>

          {/* Location */}
          <div className="form-field">
            <label>Location</label>
            <input
              className="form-input"
              type="text"
              placeholder="City, Region or Country"
              value={form.place}
              onChange={(e) => setField('place', e.target.value)}
              required
            />
          </div>

          {/* Description */}
          <div className="form-field">
            <label>Short description</label>
            <textarea
              className="form-input"
              placeholder="Describe the vibe, views, and what makes this place special…"
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              rows={4}
            />
          </div>

          {/* Category chips */}
          <div className="form-field">
            <label>Property type</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`chip-coral${form.category === cat.id ? ' active' : ''}`}
                  onClick={() => setField('category', form.category === cat.id ? '' : cat.id)}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Price */}
          <div className="form-field new-listing-price-field">
            <label>Price per night (USD)</label>
            <div style={{ position: 'relative' }}>
              <span style={{
                position: 'absolute',
                left: 16,
                top: '50%',
                transform: 'translateY(-50%)',
                fontSize: 14,
                color: 'var(--c-slate)',
              }}>$</span>
              <input
                className="form-input"
                type="number"
                min="1"
                placeholder="0"
                value={form.price}
                onChange={(e) => setField('price', e.target.value)}
                style={{ paddingLeft: 28 }}
                required
              />
            </div>
          </div>

          {/* Counters */}
          <div className="new-listing-counters">
            <Counter label="Bedrooms" value={form.bedrooms} onChange={(v) => setField('bedrooms', v)} />
            <Counter label="Beds" value={form.beds} onChange={(v) => setField('beds', v)} />
            <Counter label="Bathrooms" value={form.baths} onChange={(v) => setField('baths', v)} />
          </div>

          <PhotoUploader
            photos={form.photos}
            onChange={(photos) => setField('photos', photos)}
          />

          {/* Divider */}
          <hr className="hr" />

          {/* Submit */}
          <div className="new-listing-submit-row">
            <button
              type="submit"
              disabled={loading}
              className="new-listing-submit-btn"
              style={{
                opacity: loading ? 0.7 : 1,
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              {loading ? 'Publishing…' : 'Publish listing'}
              {!loading && <Icon.ArrowRight size={16} />}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => navigate('/')}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function NewListing() {
  return (
    <RequireHost>
      <NewListingInner />
    </RequireHost>
  );
}
