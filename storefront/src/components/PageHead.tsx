export function PageHead({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <section className="panel dark stack" style={{ padding: '56px' }}>
      <span className="pill">{eyebrow}</span>
      <h1 className="display" style={{ fontSize: 'clamp(34px,4.6vw,60px)' }}>{title}</h1>
      {text && <p className="lead">{text}</p>}
    </section>
  );
}
