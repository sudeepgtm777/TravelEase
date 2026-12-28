interface IconProps {
  name: string;
  className?: string;
}

/** An icon from the shared sprite in /img/icons.svg. */
export default function Icon({ name, className }: IconProps) {
  return (
    <svg className={className} aria-hidden="true">
      <use href={`/img/icons.svg#icon-${name}`} />
    </svg>
  );
}
