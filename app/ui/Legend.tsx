import s from "./ui.module.css";

export default function Legend({ items }: { items: [string, string][] }) {
  return (
    <p className={s.legend}>
      {items.map(([name, color]) => (
        <span key={name}>
          <i style={{ background: color }} />
          {name}
        </span>
      ))}
    </p>
  );
}
