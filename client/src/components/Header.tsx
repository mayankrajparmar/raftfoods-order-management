import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";

interface HeaderProps {
  onCartClick: () => void;
}

export function Header({ onCartClick }: HeaderProps) {
  const { itemCount } = useCart();

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link to="/" className="brand">
          <span className="brand__mark">RaftFoods</span>
          <span className="brand__tag">Order Management</span>
        </Link>
        <button
          className="cart-button"
          onClick={onCartClick}
          aria-label={`Open cart, ${itemCount} item${itemCount === 1 ? "" : "s"}`}
        >
          Cart
          {itemCount > 0 && <span className="cart-button__badge">{itemCount}</span>}
        </button>
      </div>
    </header>
  );
}
