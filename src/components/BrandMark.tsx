interface Props {
  size?: "sm" | "md" | "lg";
}

// The logo is public/favicon.svg: a shopping basket with chart bars rising out of it. Change it there only.
export default function BrandMark({ size = "md" }: Props) {
  const px = size === "lg" ? 38 : size === "sm" ? 26 : 30;
  return (
    <span className={`uf-brand uf-brand-${size}`}>
      <img src={`${import.meta.env.BASE_URL}favicon.svg`} width={px} height={px} alt="" />
      <span className="uf-wordmark">
        usefolio<span className="uf-dot">.</span>
      </span>
    </span>
  );
}
