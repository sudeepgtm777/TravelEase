interface StatItemProps {
  icon: string;
  text: string;
}

export default function StatItem({ icon, text }: StatItemProps) {
  return (
    <div className="stat-item">
      <span className="stat-icon">{icon}</span>
      <span>{text}</span>
    </div>
  );
}
