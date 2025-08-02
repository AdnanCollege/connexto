import { lazy } from "react";
import { Outlet, useLocation } from "react-router";

import App from "../../App";
import styles from "./Layout.module.css";
const SearchBox = lazy(() => import("../../components/App/SearchBox/SearchBox"));

const Layout = () => {
  const location = useLocation();

  return (
    <>
      <App />
      {location.pathname === "/search" && <SearchBox />}
      <Outlet />
    </>
  );
};

export default Layout;
