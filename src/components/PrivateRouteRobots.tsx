import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";
import { isPrivatePath } from "@/lib/site";

/** Keeps dashboards, sign-in and payment-return screens out of search results. */
const PrivateRouteRobots = () => {
  const { pathname } = useLocation();
  if (!isPrivatePath(pathname)) return null;
  return (
    <Helmet>
      <meta name="robots" content="noindex, nofollow" />
    </Helmet>
  );
};

export default PrivateRouteRobots;
