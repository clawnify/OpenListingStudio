import { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from "react-router-dom";
import { AppNav, reportLocation, type AppNavGroup } from "@clawnify/app/client";
import { BrandKitsView } from "./views/brand-kits";
import { ProductsView } from "./views/products";
import { ProductDetailView } from "./views/product-detail";
import { LaunchDetailView } from "./views/launch-detail";
import { ToolsView } from "./views/tools";

// One definition of the navigation. <AppNav> paints it as this app's own
// sidebar when the app runs on its own, and hands it to the Clawnify
// workspace's sidebar when the app runs inside it. The app reports its route
// so a reload reopens the same screen.
const NAV: AppNavGroup[] = [
  {
    items: [
      { id: "products", label: "Products", icon: "package", href: "/", home: true },
      { id: "brands", label: "Brand kits", icon: "layers", href: "/brands" },
      { id: "tools", label: "Image tools", icon: "image", href: "/tools" },
    ],
  },
];

function activeNavId(pathname: string): string {
  if (pathname.startsWith("/brands")) return "brands";
  if (pathname.startsWith("/tools")) return "tools";
  return "products";
}

function Nav() {
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    reportLocation(location.pathname + location.search);
  }, [location.pathname, location.search]);
  return (
    <AppNav
      title="Listing Studio"
      icon="package"
      groups={NAV}
      active={activeNavId(location.pathname)}
      onNavigate={(item) => item.href && navigate(item.href)}
    >
      <p className="text-xs leading-relaxed text-muted">
        OpenListingStudio
        <br />
        BYOK · open source
      </p>
    </AppNav>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <div className="flex h-dvh flex-col md:flex-row">
        <Nav />

        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
          <Routes>
            <Route path="/" element={<ProductsView />} />
            <Route path="/brands" element={<BrandKitsView />} />
            <Route path="/products/:id" element={<ProductDetailView />} />
            <Route path="/launches/:id" element={<LaunchDetailView />} />
            <Route path="/tools" element={<ToolsView />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
