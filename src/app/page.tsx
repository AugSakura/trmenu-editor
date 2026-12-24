"use client";

import { useRouter } from "next/navigation";
import { SidebarInset, useSidebar } from "@/components/ui/sidebar";
import WelcomePage from "@/components/welcome-page";
import { useMenuStore } from "@/store/menu-store";
import { navigateToMenu } from "@/lib/config";

export default function Home() {
  const router = useRouter();
  const { isMobile, setOpen, setOpenMobile } = useSidebar();
  const createMenu = useMenuStore((state) => state.createMenu);

  // 创建空白菜单
  const handleCreateBlank = () => {
    const menuId = createMenu();
    if (isMobile) setOpenMobile(false);
    else setOpen(false);
    router.push(navigateToMenu(menuId));
  };

  return (
    <SidebarInset>
      <WelcomePage onCreateBlank={handleCreateBlank} />
    </SidebarInset>
  );
}
