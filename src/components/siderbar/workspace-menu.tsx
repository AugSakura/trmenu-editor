"use client";

import { useRouter, usePathname } from "next/navigation";
import { Home, History, File, List, X } from "lucide-react";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { useMenuStore } from "@/store/menu-store";

export function WorkspaceMenu({
  onOpenMenu,
}: {
  onOpenMenu: (id: string) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();

  // 直接从 zustand 获取数据
  const recentItems = useMenuStore((state) => state.recentItems);
  const clearRecent = useMenuStore((state) => state.clearRecent);
  const menus = useMenuStore((state) => state.menus);
  const groups = useMenuStore((state) => state.menuGroups);
  const selectedMenuId = useMenuStore((state) => state.selectedMenuId);
  const groupNames = new Map(groups.map(({ id, name }) => [id, name]));

  return (
    <SidebarGroup className="py-0">
      <div className="group-data-[collapsible=icon]:hidden">
        <SidebarGroupLabel>工作区</SidebarGroupLabel>
      </div>
      <div className="hidden h-8 items-center px-2 group-data-[collapsible=icon]:flex">
        <Separator />
      </div>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            onClick={() => router.push("/")}
            isActive={pathname === "/"}
            tooltip="首页"
          >
            <Home className="h-4 w-4 shrink-0" />
            <span className="truncate">首页</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton tooltip="最近使用">
                <History className="h-4 w-4 shrink-0" />
                <span className="truncate">最近使用</span>
                {recentItems.length > 0 && (
                  <span className="text-muted-foreground ml-auto text-xs">
                    {recentItems.length}
                  </span>
                )}
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64">
              {recentItems.length === 0 ? (
                <div className="px-2 py-6 text-center">
                  <History className="mx-auto mb-2 h-8 w-8 opacity-20" />
                  <p className="text-muted-foreground text-xs">
                    暂无最近打开的菜单
                  </p>
                </div>
              ) : (
                <>
                  <div className="px-2 py-1.5">
                    <p className="text-muted-foreground text-xs font-medium">
                      最近打开
                    </p>
                  </div>
                  {recentItems.map((item, index) => (
                    <DropdownMenuItem
                      key={item.menuId}
                      onSelect={() => onOpenMenu(item.menuId)}
                      className="cursor-pointer"
                    >
                      <File className="mr-2 h-4 w-4 shrink-0" />
                      <span className="flex-1 truncate text-sm">
                        {item.menuName}
                      </span>
                      <span className="text-muted-foreground ml-2 text-xs">
                        {index < 9 && `⌘${index + 1}`}
                      </span>
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={clearRecent}
                    className="text-destructive text-sm"
                  >
                    <X className="mr-2 h-4 w-4" />
                    清空历史记录
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
        <SidebarMenuItem className="hidden group-data-[collapsible=icon]:block">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton tooltip="所有菜单" aria-label="所有菜单">
                <List className="size-4 shrink-0" />
                <span className="truncate">所有菜单</span>
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side="right"
              align="start"
              className="max-h-[var(--radix-dropdown-menu-content-available-height)] w-64 overflow-y-auto"
            >
              {menus.length === 0 && (
                <p className="text-muted-foreground px-2 py-3 text-xs">
                  暂无菜单
                </p>
              )}
              {[...menus]
                .sort((a, b) => a.order - b.order)
                .map((menu) => (
                  <DropdownMenuItem
                    key={menu.id}
                    onSelect={() => onOpenMenu(menu.id)}
                    aria-current={
                      menu.id === selectedMenuId ? "page" : undefined
                    }
                    className="aria-[current=page]:bg-accent"
                  >
                    <File className="size-4 shrink-0" />
                    <span className="flex-1 truncate">{menu.name}</span>
                    {menu.groupId && (
                      <span className="text-muted-foreground max-w-[40%] truncate text-xs">
                        {groupNames.get(menu.groupId)}
                      </span>
                    )}
                  </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
  );
}
