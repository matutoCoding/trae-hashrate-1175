import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { useStoreInit } from "@/hooks/useStoreInit";

export const Layout = () => {
  useStoreInit();

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 min-h-screen overflow-x-hidden">
        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
};
