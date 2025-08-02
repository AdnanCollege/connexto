import { lazy } from "react";
import { Outlet } from "react-router";

const ChatMessages = lazy(() => import("../../components/App/ChatMessages/ChatMessages.jsx"));
const Header = lazy(() => import("../../components/App/Header/Header.jsx"));
const Sidebar = lazy(() => import("../../components/App/Sidebar/Sidebar.jsx"));

import styles from "./HomePage.module.css";

const HomePage = () => {
  return (
    <div className="app">
      <Header />
      <div className={`${styles.app__content}`}>
        <Sidebar />
        <ChatMessages />
        <Outlet />
      </div>
    </div>
  );
};

export default HomePage;
