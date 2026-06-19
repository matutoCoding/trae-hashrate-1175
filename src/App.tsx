import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { Dashboard } from "@/pages/Dashboard";
import { Schedule } from "@/pages/Schedule";
import { Conflicts } from "@/pages/Conflicts";
import { Quota } from "@/pages/Quota";
import { Consumption } from "@/pages/Consumption";
import { Maintainers } from "@/pages/Maintainers";
import { Customers } from "@/pages/Customers";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/conflicts" element={<Conflicts />} />
          <Route path="/quota" element={<Quota />} />
          <Route path="/consumption" element={<Consumption />} />
          <Route path="/maintainers" element={<Maintainers />} />
          <Route path="/customers" element={<Customers />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
