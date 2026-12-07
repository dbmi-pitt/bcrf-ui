export default function UserSummary({ user }) {
  return (
    <div className="text-wrap text-break">
      <strong className="d-block">{user.name || user.email}</strong>
      <span className="text-muted">
        {[user.name && user.email, user.organization]
          .filter(Boolean)
          .join(' \u00b7 ')}
      </span>
    </div>
  );
}
