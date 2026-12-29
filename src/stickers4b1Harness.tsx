import React, { useEffect } from "react";
import ReactDOM from "react-dom";
import { AuthenticateProvider } from "./components/context/AuthenticateContext";
import { ThemeProvider } from "./components/context/ThemeContext";
import { ToastProvider } from "./components/context/ToastContext";
import { UserProvider, useUserContext } from "./components/context/UserContext";
import Stickers from "./components/Views/Stickers";
import { AycoroAuthUserPerfilModel } from "./components/Models/User/AycoroAuthUserPerfilModel";

const HarnessSession = ({ children }: { children: React.ReactNode }) => {
  const { saveUser } = useUserContext();
  useEffect(() => {
    const profile = new AycoroAuthUserPerfilModel();
    profile.user = {
      id: "harness-admin",
      roleType: "NORMAL",
      permissions: ["p30", "p31", "p32", "p33", "p34", "p35"],
    } as any;
    saveUser(profile);
  }, [saveUser]);
  return <>{children}</>;
};

ReactDOM.render(
  <ThemeProvider>
    <AuthenticateProvider>
      <UserProvider>
        <ToastProvider>
          <HarnessSession>
            <div data-harness="stickers-4b1">
              <Stickers />
            </div>
          </HarnessSession>
        </ToastProvider>
      </UserProvider>
    </AuthenticateProvider>
  </ThemeProvider>,
  document.getElementById("root"),
);
