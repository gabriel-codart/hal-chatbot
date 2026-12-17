import "react";
import { NavLink } from "react-router-dom";

interface HeaderProps {
  theme: "dark" | "light";
  onToggleTheme: () => void;
}

function Header({ theme, onToggleTheme }: HeaderProps) {
  return (
    <header className="chat-header">
      <div className="chat-header__profile">
        <img
          src="/hal-9000.png"
          alt="HAL"
          className="chat-header__avatar"
        />
        <div className="chat-header__meta">
          <strong className="chat-header__name">HAL</strong>
          <span className="chat-header__status">Online</span>
        </div>
      </div>

      <div className="chat-header__actions">
        <button
          type="button"
          className="theme-toggle"
          onClick={onToggleTheme}
          aria-label="Alternar tema claro e escuro"
        >
          {theme === "dark" ? "Tema claro" : "Tema escuro"}
        </button>
        <NavLink
          to="https://github.com/gabriel-codart/hal-chatbot"
          target="_blank"
          rel="noreferrer"
          className="header-repo-link"
        >
          GitHub
        </NavLink>
      </div>
    </header>
  );
}

export default Header;