import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="grid justify-items-start gap-4 py-16">
      <p className="font-display text-7xl font-black text-turf">404</p>
      <h1 className="text-2xl font-bold">Такої сторінки немає</h1>
      <p className="text-muted">Можливо, адресу набрано з помилкою або команду перейменували.</p>
      <Link to="/" className="btn">
        До таблиці
      </Link>
    </div>
  );
}
