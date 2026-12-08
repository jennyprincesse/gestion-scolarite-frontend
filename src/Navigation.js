import { Link } from 'react-router-dom';
import './Navigation.css';

function Navigation() {
  return (
    <nav className="navigation">
      <ul>
        <li><Link to="/">Login</Link></li>
        <li><Link to="/Sidebar">sidebar</Link></li>
        {/* Add more links as you create more pages */}
      </ul>
    </nav>
  );
}

export default Navigation;
