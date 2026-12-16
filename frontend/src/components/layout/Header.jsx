'use client';

import './Header.css';

function Header({
  leftSlot,
  centerSlot,
  rightSlot,
  contained = false,
  className = '',
}) {
  return (
    <header className={`app-header ${className}`.trim()}>
      <div
        className={`app-header-inner ${contained ? 'container is-contained' : ''}`.trim()}
      >
        {leftSlot && <div className="app-header-left">{leftSlot}</div>}
        {centerSlot && <div className="app-header-center">{centerSlot}</div>}
        {rightSlot && <div className="app-header-right">{rightSlot}</div>}
      </div>
    </header>
  );
}

export default Header;
