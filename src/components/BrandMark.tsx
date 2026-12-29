interface Props {
  size?: "sm" | "md" | "lg";
}

// The logo is public/logo.svg: a shopping basket with chart bars rising out of it. Change it there only.
// If it changes, give the file a new name: Cloudflare and browsers keep the old one for hours.
export default function BrandMark({ size = "md" }: Props) {
  const px = size === "lg" ? 38 : size === "sm" ? 26 : 30;
  return (
    <span className={`uf-brand uf-brand-${size}`}>
      <img src={`${import.meta.env.BASE_URL}logo.svg`} width={px} height={px} alt="" />
      <span className="uf-wordmark">
        usefolio<span className="uf-dot">.</span>
      </span>
    </span>
  );
}
