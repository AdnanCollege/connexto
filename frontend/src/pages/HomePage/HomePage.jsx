import { lazy } from "react";
import { Outlet } from "react-router";

const ChatMessages = lazy(() => import("../../components/App/ChatMessages/ChatMessages.jsx"));
const Header = lazy(() => import("../../components/App/Header/Header.jsx"));
const Sidebar = lazy(() => import("../../components/App/Sidebar/Sidebar.jsx"));

import styles from "./HomePage.module.css";
import AiSideBar from "../../components/App/AiSideBar/AiSideBar.jsx";
import { useState } from "react";

const HomePage = () => {
  const [ isMenuClicked, setIsMenuClicked ] = useState(false);

  return (
    <div className="app">
      <Header />
      <div className={`${styles.app__content}`}>
        <Sidebar />
        <ChatMessages setIsMenuClicked={setIsMenuClicked} />
        <AiSideBar isMenuClicked={isMenuClicked} setIsMenuClicked={setIsMenuClicked} />
        <Outlet />
      </div>
    </div>
  );
};

export default HomePage;
