'use client';

const CATEGORY_THEMES = {
  fruits: { bg: '#ecfdf5', fg: '#15803d', accent: '#ef4444' },
  dairy: { bg: '#eff6ff', fg: '#1d4ed8', accent: '#f59e0b' },
  staples: { bg: '#fefce8', fg: '#a16207', accent: '#d97706' },
  beverages: { bg: '#fff7ed', fg: '#c2410c', accent: '#f97316' },
};

export function CategoryArtwork({ categoryId = '', size = 28 }) {
  const key = String(categoryId).toLowerCase();

  if (key.includes('fruit') || key.includes('veg')) {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <path d="M18 9c0-2.5 2-4.5 4.5-4.5-.2 2.4-2 4.3-4.5 4.5Z" fill="#16a34a" />
        <path
          d="M18 11c-5.5 0-9.5 4-9.5 9.2 0 5.4 3.8 10.3 9.5 10.3s9.5-4.9 9.5-10.3C27.5 15 23.5 11 18 11Z"
          fill="#ef4444"
        />
        <ellipse cx="14.2" cy="17.5" rx="1.6" ry="3.2" transform="rotate(-18 14.2 17.5)" fill="#fca5a5" opacity="0.65" />
        <path d="M18 11V7.5" stroke="#78350f" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (key.includes('dairy') || key.includes('bakery')) {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <path d="M12 10h12l2 4.5V29a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V14.5L12 10Z" fill="#ffffff" stroke="#2563eb" strokeWidth="1.8" />
        <path d="M13 7h10v3H13z" fill="#93c5fd" stroke="#2563eb" strokeWidth="1.6" />
        <rect x="10.8" y="18" width="14.4" height="7" fill="#dbeafe" />
        <circle cx="18" cy="21.5" r="2.2" fill="#2563eb" />
      </svg>
    );
  }

  if (key.includes('staple') || key.includes('grain')) {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <rect x="8" y="10" width="20" height="20" rx="5" fill="#fef3c7" stroke="#b45309" strokeWidth="1.8" />
        <path d="M12 10V7.5A1.5 1.5 0 0 1 13.5 6h9A1.5 1.5 0 0 1 24 7.5V10" fill="#fde68a" stroke="#b45309" strokeWidth="1.8" />
        <circle cx="18" cy="20" r="4.5" fill="#d97706" opacity="0.28" />
        <path d="M18 15.5v9M15.5 18l2.5 2.5L20.5 18" stroke="#92400e" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }

  if (key.includes('beverage') || key.includes('drink')) {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <path d="M12 12h12l-1.5 17a2 2 0 0 1-2 1.8h-5a2 2 0 0 1-2-1.8L12 12Z" fill="#fed7aa" stroke="#ea580c" strokeWidth="1.8" />
        <path d="M10.5 12h15" stroke="#ea580c" strokeWidth="2" strokeLinecap="round" />
        <path d="M21 12l3-6h3" stroke="#16a34a" strokeWidth="2" strokeLinecap="round" />
        <circle cx="18" cy="20" r="3" fill="#f97316" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect x="7" y="10" width="22" height="20" rx="4" fill="#dcfce7" stroke="#0c831f" strokeWidth="1.8" />
      <path d="M13 10V8a5 5 0 0 1 10 0v2" stroke="#0c831f" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function getArtworkConfig(product = {}) {
  const name = String(product.name || '').toLowerCase();
  const category = String(product.category || '').toLowerCase();

  if (name.includes('milk') || name.includes('curd') || name.includes('paneer')) {
    return { kind: 'milk', ...CATEGORY_THEMES.dairy };
  }
  if (name.includes('bread') || name.includes('bun') || name.includes('bakery') || name.includes('egg')) {
    return { kind: 'bread', bg: '#fffbeb', fg: '#b45309', accent: '#f59e0b' };
  }
  if (name.includes('apple') || name.includes('banana') || name.includes('tomato') || name.includes('avocado')) {
    return { kind: 'fruit', ...CATEGORY_THEMES.fruits };
  }
  if (name.includes('spinach') || name.includes('leaf') || name.includes('coriander') || category === 'fruits') {
    return { kind: 'greens', bg: '#ecfdf5', fg: '#15803d', accent: '#22c55e' };
  }
  if (name.includes('coffee') || name.includes('tea')) {
    return { kind: 'coffee', bg: '#f5f3ff', fg: '#6d28d9', accent: '#8b5cf6' };
  }
  if (name.includes('juice') || name.includes('coconut') || category === 'beverages') {
    return { kind: 'juice', ...CATEGORY_THEMES.beverages };
  }
  if (category === 'staples' || name.includes('rice') || name.includes('atta') || name.includes('oil') || name.includes('almond')) {
    return { kind: 'staple', ...CATEGORY_THEMES.staples };
  }
  return { kind: 'generic', bg: '#ecfdf5', fg: '#0c831f', accent: '#16a34a' };
}

export function ProductArtwork({ product, size = 76 }) {
  const cfg = getArtworkConfig(product);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: `radial-gradient(circle at 50% 42%, ${cfg.bg} 0%, var(--color-surface-muted) 100%)`,
      }}
      aria-hidden="true"
    >
      {cfg.kind === 'milk' && (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
          <rect x="20" y="18" width="24" height="36" rx="4" fill="#ffffff" stroke={cfg.fg} strokeWidth="2.4" />
          <path d="M22 18l4-7h12l4 7" fill="#dbeafe" stroke={cfg.fg} strokeWidth="2.4" strokeLinejoin="round" />
          <rect x="24" y="7" width="16" height="4" rx="1.5" fill={cfg.fg} />
          <rect x="21.5" y="29" width="21" height="14" fill="#dbeafe" />
          <circle cx="32" cy="36" r="4" fill={cfg.fg} opacity="0.85" />
        </svg>
      )}

      {cfg.kind === 'bread' && (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
          <path
            d="M14 28c0-7 6.5-12 18-12s18 5 18 12c0 2.8-1.3 4.8-3 5.8V48a3 3 0 0 1-3 3H20a3 3 0 0 1-3-3V33.8c-1.7-1-3-3-3-5.8Z"
            fill="#fde68a"
            stroke={cfg.fg}
            strokeWidth="2.4"
          />
          <path d="M23 24c2 2 5 2 7 0M34 24c2 2 5 2 7 0M25 36h14" stroke={cfg.fg} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )}

      {cfg.kind === 'fruit' && (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
          <path d="M32 16c0-4.5 3.6-8 8-8-.4 4.5-3.6 8-8 8Z" fill="#16a34a" />
          <path
            d="M32 19c-9.5 0-16.5 7-16.5 16.5C15.5 45.2 22.3 53 32 53s16.5-7.8 16.5-17.5C48.5 26 41.5 19 32 19Z"
            fill="#ef4444"
          />
          <ellipse cx="24.5" cy="30.5" rx="3" ry="6" transform="rotate(-18 24.5 30.5)" fill="#fecaca" opacity="0.7" />
          <path d="M32 19v-6" stroke="#78350f" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      )}

      {cfg.kind === 'greens' && (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
          <path
            d="M18 44c0-15 10-28 28-30-2 18-12 30-28 30Z"
            fill="#4ade80"
            stroke={cfg.fg}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M16 50c8-8 16-17 26-28M27 36h8M22 42h9"
            stroke={cfg.fg}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      )}

      {cfg.kind === 'coffee' && (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
          <rect x="18" y="21" width="24" height="30" rx="5" fill="#ede9fe" stroke={cfg.fg} strokeWidth="2.4" />
          <rect x="16" y="15" width="28" height="6" rx="2" fill={cfg.fg} />
          <path d="M42 27h4.5a4.5 4.5 0 0 1 0 9H42" stroke={cfg.fg} strokeWidth="2.4" />
          <circle cx="30" cy="36" r="5" fill={cfg.accent} opacity="0.45" />
        </svg>
      )}

      {cfg.kind === 'juice' && (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
          <path d="M21 20h22l-2.5 31a3 3 0 0 1-3 2.7h-11a3 3 0 0 1-3-2.7L21 20Z" fill="#fed7aa" stroke={cfg.fg} strokeWidth="2.4" />
          <path d="M18 20h28" stroke={cfg.fg} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M36 20l6-10h6" stroke="#16a34a" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="32" cy="36" r="6" fill={cfg.accent} />
        </svg>
      )}

      {cfg.kind === 'staple' && (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
          <rect x="16" y="19" width="32" height="34" rx="6" fill="#fef3c7" stroke={cfg.fg} strokeWidth="2.4" />
          <path d="M22 19v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5" fill="#fde68a" stroke={cfg.fg} strokeWidth="2.4" />
          <circle cx="32" cy="36" r="8" fill={cfg.accent} opacity="0.3" />
          <path d="M32 28v16M27.5 33 32 37.5 36.5 33" stroke={cfg.fg} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )}

      {cfg.kind === 'generic' && (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
          <rect x="15" y="21" width="34" height="31" rx="6" fill="#dcfce7" stroke={cfg.fg} strokeWidth="2.4" />
          <path d="M24 21v-4a8 8 0 0 1 16 0v4" stroke={cfg.fg} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="32" cy="36" r="5" fill={cfg.fg} opacity="0.25" />
        </svg>
      )}
    </div>
  );
}
