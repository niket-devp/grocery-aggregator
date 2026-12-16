import { Link } from 'react-router-dom';
import './Footer.css';

function Footer({
  brandText = 'FreshCart Grocery Aggregator',
  links = [],
  contained = true,
}) {
  return (
    <footer className="app-footer">
      <div className={`${contained ? 'container ' : ''}row-between`.trim()}>
        <span>{brandText}</span>
        {links.length > 0 && (
          <nav className="app-footer-links" aria-label="Footer navigation">
            {links.map((item) => (
              <Link key={item.to} to={item.to}>
                {item.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </footer>
  );
}

export default Footer;
