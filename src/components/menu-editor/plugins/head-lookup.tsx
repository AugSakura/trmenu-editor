"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface PlayerProfile {
  id: string;
  name: string;
}

export function HeadLookup({
  onSelect,
}: {
  onSelect: (name: string, preview: string) => void;
}) {
  const [name, setName] = useState("");
  const [result, setResult] = useState<PlayerProfile>();
  const [status, setStatus] = useState("");

  useEffect(() => {
    const username = name.trim();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setStatus("正在查询玩家");
      try {
        const response = await fetch(
          "https://api.minetools.eu/uuid/" + encodeURIComponent(username),
          { signal: controller.signal }
        );
        if (!response.ok) throw new Error("lookup failed");
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (
          typeof data.id === "string" &&
          /^[a-f0-9]{32}$/i.test(data.id) &&
          typeof data.name === "string"
        ) {
          setResult({ id: data.id, name: data.name });
          setStatus("");
        } else {
          setStatus("没有找到该玩家");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("查询失败，请稍后重试");
      }
    }, 500);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [name]);

  const preview = result
    ? "https://mc-heads.net/avatar/" + result.id + "/64"
    : "";
  return (
    <div className="space-y-2 rounded-md border p-3">
      <Input
        type="search"
        aria-label="搜索 Java 玩家头颅"
        placeholder="输入 Java 玩家名联网查找"
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          setResult(undefined);
          setStatus("");
        }}
        className="text-sm"
      />
      {status && (
        <p role="status" className="text-muted-foreground text-xs">
          {status}
        </p>
      )}
      {result && (
        <Button
          type="button"
          variant="outline"
          onClick={() => onSelect(result.name, preview)}
          className="h-auto min-h-9 gap-2"
        >
          <Image
            unoptimized
            src={preview}
            alt=""
            width={24}
            height={24}
            className="[image-rendering:pixelated]"
          />
          {result.name}
        </Button>
      )}
    </div>
  );
}
