export function PageHeader({ title, subtitle, actions }) {
  const words = String(title).split(' ');
  return (
    <header className="page-head">
      <div className="grow">
        <h1 aria-label={title}>
          {words.map((w, i) => <span key={i} aria-hidden="true" className="reveal-word" style={{ '--i': i, marginRight: i < words.length - 1 ? '0.28em' : 0 }}>{w}</span>)}
        </h1>
        {subtitle ? <p className="page-sub">{subtitle}</p> : null}
      </div>
      {actions ? <div className="page-actions">{actions}</div> : null}
    </header>
  );
}
