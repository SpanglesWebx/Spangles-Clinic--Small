import { Link } from "react-router-dom";
import { HiArrowLeft } from "react-icons/hi";
import { theme } from "../styles/theme";

export default function BackLink({ to, children, className = "" }) {
  return (
    <Link to={to} className={`${theme.btnOutline} ${theme.hoverText} ${className}`.trim()}>
      <HiArrowLeft className="mr-1" />
      {children}
    </Link>
  );
}
