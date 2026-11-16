import logo from "../../../assets/logo.png";

interface BrandLogoProps {
  className: string;
}

function BrandLogo({ className }: BrandLogoProps) {
  return (
    <img
      src={logo}
      className={className}
      alt=""
      aria-hidden="true"
      style={{ display: "block", objectFit: "contain" }}
    />
  );
}

export default BrandLogo;
