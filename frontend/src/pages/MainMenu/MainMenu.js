import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MENU } from '../../data/menu';
import { useKeyboard } from '../../context/useKeyboard';
import './MainMenu.css'; // Import the new stylesheet

export default function MainMenu() {
  const [active, setActive] = useState(0);
  const navigate = useNavigate();
  const activeRef = useRef(active);
  activeRef.current = active;

  /* ⌨️ Keyboard handler remains the same */
  useKeyboard({
    onKey(e) {
      switch (e.key) {
        case 'ArrowUp':
          setActive(i => (i - 1 + MENU.length) % MENU.length);
          return true;
        case 'ArrowDown':
          setActive(i => (i + 1) % MENU.length);
          return true;
        case 'Enter':
          navigate(`/keyboard/${MENU[activeRef.current].slug}`);
          return true;
        default:
          return false;
      }
    },
  });

  /* 👉 Manage browser focus for accessibility */
  useEffect(() => {
    const el = document.getElementById(`menu-item-${MENU[active].slug}`);
    if (el) el.focus();
  }, [active]);

  return (
    <div className="menu-container">
      <h1 className="menu-title">Main Menu</h1>
      <ul
        role="listbox"
        aria-activedescendant={`menu-item-${MENU[active].slug}`}
        className="menu-list"
      >
        {MENU.map((item, index) => (
          <li
            key={item.slug}
            id={`menu-item-${item.slug}`} // Use a more unique ID
            role="option"
            aria-selected={index === active}
            tabIndex={index === active ? 0 : -1}
            className={`menu-item ${index === active ? 'active' : ''}`}
            onClick={() => navigate(`/keyboard/${item.slug}`)} // Add onClick for mouse users
          >
            <span className="menu-icon">{item.icon}</span>
            <span className="menu-label">{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
