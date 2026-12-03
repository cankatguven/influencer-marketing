"use client";
export function Avatar({
  id,
  name,
  size = 36,
  photo,
}: {
  id?: string;
  name?: string;
  size?: number;
  photo?: string;
}) {
  return photo || (id && !id.includes(":")) ? (
    <img
      className="avatar"
      src={photo ?? `/images/creator-${id}.jpg`}
      alt={name || ""}
      width={size}
      height={size}
    />
  ) : (
    <span
      className="avatar avatar-initial"
      style={{ width: size, height: size }}
    >
      {name
        ?.split(" ")
        .map((s) => s[0])
        .slice(0, 2)
        .join("") || "AM"}
    </span>
  );
}
export function AvatarStack({ ids }: { ids: string[] }) {
  return (
    <div className="avatar-stack">
      {ids.slice(0, 4).map((id) => (
        <Avatar key={id} id={id} size={26} />
      ))}
      {ids.length > 4 && <span className="avatar more">+{ids.length - 4}</span>}
    </div>
  );
}
